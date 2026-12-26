# Database encryption at rest

MariaDB encrypts the database files on disk. The app and Prisma need no changes: they read and write plain values, and MariaDB encrypts pages as it writes them to disk and decrypts them as it reads them back.

| Protects against | Does not protect against |
|---|---|
| A stolen laptop, disk or server image | Anyone who can log in to the database (leaked `DATABASE_URL`, phpMyAdmin, SQL access) |
| Someone copying the data directory (`.ibd` files, redo log, temp files) | A `mysqldump` / `prisma` export: dumps are plaintext, so protect them separately |

Passwords and reset/verification tokens are already bcrypt/SHA hashed in the app. Connections to a remote database already use TLS (`src/lib/prisma.ts`).

## Which database needs this

| Database | What to do |
|---|---|
| **Local MariaDB / XAMPP** (`LOCAL_DATABASE_URL`) | Follow the steps below. |
| **Self-hosted MariaDB** (Oracle VM fallback in [deployment.md](deployment.md)) | Follow the steps below on the VM. |
| **Aiven MySQL** (`CLOUD_DATABASE_URL`, used by Render) | Nothing to configure. Aiven encrypts the storage volume of every service itself, and you can't load key plugins on it. `pnpm db:encryption` says so when it sees an Aiven host. |

## Turn it on (MariaDB 10.4+)

Before you start, take a dump of anything you can't lose (`mariadb-dump -u root -p --all-databases > before-encryption.sql`). Turning encryption on is quick, but turning it off means rebuilding the data directory (see [the last section](#turn-it-off-again)).

### 1. Make a key file

The key file holds `<key id>;<64 hex chars>` (a 256-bit key). Keep it **outside** the repo and outside the MariaDB data directory.

Linux / macOS / Git Bash:

```bash
sudo mkdir -p /etc/mysql/encryption
echo "1;$(openssl rand -hex 32)" | sudo tee /etc/mysql/encryption/keyfile >/dev/null
sudo chown mysql:mysql /etc/mysql/encryption/keyfile
sudo chmod 600 /etc/mysql/encryption/keyfile
```

Windows PowerShell (for XAMPP, or the MariaDB MSI installer):

```powershell
New-Item -ItemType Directory -Force C:\mariadb-keys | Out-Null
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
"1;" + -join ($bytes | ForEach-Object { $_.ToString("x2") }) | Set-Content -NoNewline C:\mariadb-keys\keyfile
```

### 2. Add the settings

Add this under `[mysqld]` in the server config, then change the key file path:

- Linux: `/etc/mysql/mariadb.conf.d/99-encryption.cnf` (new file) or `/etc/my.cnf`
- XAMPP: `C:\xampp\mysql\bin\my.ini`
- MariaDB MSI: `C:\Program Files\MariaDB <version>\data\my.ini`

```ini
[mysqld]
# Key management: reads the key file from step 1.
plugin_load_add = file_key_management
file_key_management_filename = /etc/mysql/encryption/keyfile
# On Windows use forward slashes:  C:/mariadb-keys/keyfile
file_key_management_encryption_algorithm = AES_CTR

# What to encrypt.
innodb_encrypt_tables = ON
innodb_encrypt_log = ON
innodb_encrypt_temporary_tables = ON
encrypt_tmp_files = ON
encrypt_tmp_disk_tables = ON
encrypt_binlog = ON
aria_encrypt_tables = ON

# Background threads encrypt tables that already exist.
innodb_encryption_threads = 4
```

Don't set `innodb_encryption_rotate_key_age = 0`. That value stops the background threads, so tables that already exist stay plaintext.

### 3. Restart MariaDB

- Linux: `sudo systemctl restart mariadb`
- XAMPP: Stop and Start **MySQL** in the control panel.
- Windows service: `net stop MariaDB` then `net start MariaDB` (admin prompt).

If it won't start, the error log names the problem. It is usually a wrong key file path or Windows backslashes.

New tables are encrypted right away. Existing tables are encrypted in the background, which takes a few seconds for a dev-sized database.

### 4. Check it

```bash
pnpm db:encryption
```

This is read-only. It reports the key plugin, the settings above, TLS on the connection, and the table count, e.g. `Tables encrypted: 40/40`. It exits with code 1 if any table is still plaintext. The database user needs the `PROCESS` privilege (root has it).

## Keep the key safe

- **If you lose the key file, you lose the database.** Once the data is encrypted, MariaDB will not even start without the key, even if you turn the options back off. Keep a copy somewhere other than the database machine, such as a password manager or a USB stick.
- Never commit the key file or paste it into `.env`.
- Backups of the data directory are encrypted with the same key, so back the key up next to them (but not inside them).

## Turn it off again

You can't decrypt in place. Setting the options back to `OFF` leaves the existing files encrypted, and MariaDB's own system tablespace (`ibdata1`) stays encrypted for good. Removing the key lines after that stops MariaDB from starting. To go back to plaintext you rebuild the data directory:

1. With encryption still on, dump the app database: `mariadb-dump -u root -p --databases katuwang_db > katuwang.sql`. Do this for any other database you keep on the server too.
2. Stop MariaDB and remove the encryption lines from the config.
3. Move the old data directory aside and create a fresh one. On Linux, run `mariadb-install-db`. On XAMPP, copy `C:\xampp\mysql\backup` to `C:\xampp\mysql\data`.
4. Start MariaDB, import the dump with `mariadb -u root -p < katuwang.sql`, and set the root password again if you had one.
5. `pnpm db:encryption` should now show `Key management plugin: NONE`.
