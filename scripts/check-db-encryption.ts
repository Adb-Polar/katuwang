import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import {
  missingMariaDbSettings,
  summarizeTableEncryption,
  type TableEncryptionRow,
} from "../src/lib/dbEncryptionReport";

/**
 * Read-only check of encryption at rest for the database in DATABASE_URL.
 * Changes nothing. Setup steps: docs/guides/database-encryption.md
 *
 *   pnpm db:encryption
 */

type VariableRow = { Variable_name: string; Value: string };

async function readVariables(names: string[]): Promise<Record<string, string>> {
  const rows = await prisma.$queryRawUnsafe<VariableRow[]>(
    `SHOW GLOBAL VARIABLES WHERE Variable_name IN (${names.map(() => "?").join(",")})`,
    ...names,
  );
  return Object.fromEntries(rows.map((row) => [row.Variable_name, row.Value]));
}

async function readMariaDbTables(schema: string): Promise<TableEncryptionRow[]> {
  const plugins = await prisma.$queryRaw<{ PLUGIN_NAME: string }[]>`
    SELECT PLUGIN_NAME FROM information_schema.PLUGINS
    WHERE PLUGIN_TYPE = 'ENCRYPTION' AND PLUGIN_STATUS = 'ACTIVE'`;
  console.log(
    `Key management plugin: ${plugins.length ? plugins.map((p) => p.PLUGIN_NAME).join(", ") : "NONE (encryption is off)"}`,
  );

  const variables = await readVariables([
    "innodb_encrypt_tables",
    "innodb_encrypt_log",
    "encrypt_tmp_files",
    "encrypt_binlog",
    "innodb_encryption_threads",
    "innodb_encryption_rotate_key_age",
  ]);
  for (const [name, value] of Object.entries(variables)) console.log(`  ${name} = ${value}`);

  const missing = missingMariaDbSettings(variables);
  if (missing.length) console.log(`  Not ON: ${missing.join(", ")}`);
  if (variables.innodb_encryption_rotate_key_age === "0") {
    console.log("  innodb_encryption_rotate_key_age = 0 stops background encryption of existing tables.");
  }

  const rows = await prisma.$queryRaw<
    { table: string; scheme: number | bigint | null; rotating: number | bigint | null; page: number | bigint | null }[]
  >`
    SELECT t.TABLE_NAME AS \`table\`, e.ENCRYPTION_SCHEME AS scheme,
           e.ROTATING_OR_FLUSHING AS rotating, e.KEY_ROTATION_PAGE_NUMBER AS page
    FROM information_schema.TABLES t
    LEFT JOIN information_schema.INNODB_TABLESPACES_ENCRYPTION e
      ON e.NAME = CONCAT(t.TABLE_SCHEMA, '/', t.TABLE_NAME)
    WHERE t.TABLE_SCHEMA = ${schema} AND t.ENGINE = 'InnoDB'
    ORDER BY t.TABLE_NAME`;

  return rows.map((row) => ({
    table: row.table,
    encrypted: Number(row.scheme) === 1,
    inProgress: Number(row.rotating) === 1 || row.page !== null,
  }));
}

async function readMySqlTables(schema: string): Promise<TableEncryptionRow[]> {
  const variables = await readVariables(["default_table_encryption", "innodb_redo_log_encrypt"]);
  for (const [name, value] of Object.entries(variables)) console.log(`  ${name} = ${value}`);

  const rows = await prisma.$queryRaw<{ table: string; encryption: string | null }[]>`
    SELECT t.TABLE_NAME AS \`table\`, s.ENCRYPTION AS encryption
    FROM information_schema.TABLES t
    LEFT JOIN information_schema.INNODB_TABLESPACES s
      ON s.NAME = CONCAT(t.TABLE_SCHEMA, '/', t.TABLE_NAME)
    WHERE t.TABLE_SCHEMA = ${schema} AND t.ENGINE = 'InnoDB'
    ORDER BY t.TABLE_NAME`;

  return rows.map((row) => ({ table: row.table, encrypted: row.encryption === "Y" }));
}

async function main() {
  const [{ version, schema }] = await prisma.$queryRaw<{ version: string; schema: string | null }[]>`
    SELECT VERSION() AS version, DATABASE() AS \`schema\``;
  if (!schema) throw new Error("DATABASE_URL does not name a database.");

  const isMariaDb = version.toLowerCase().includes("mariadb");
  const host = new URL(process.env.DATABASE_URL ?? "mysql://unknown").hostname;
  console.log(`Server: ${version} (${host}), database: ${schema}`);

  const ssl = await prisma.$queryRawUnsafe<VariableRow[]>("SHOW SESSION STATUS LIKE 'Ssl_cipher'");
  console.log(`Connection TLS: ${ssl[0]?.Value ? ssl[0].Value : "none (fine for localhost only)"}`);

  const rows = isMariaDb ? await readMariaDbTables(schema) : await readMySqlTables(schema);
  const verdict = summarizeTableEncryption(rows);

  console.log(`\nTables encrypted: ${verdict.encrypted.length}/${verdict.total}`);
  if (verdict.inProgress.length) console.log(`Still encrypting: ${verdict.inProgress.join(", ")}`);
  if (verdict.plaintext.length) console.log(`Not encrypted: ${verdict.plaintext.join(", ")}`);

  if (verdict.allEncrypted) {
    console.log("\nOK: every table in this database is encrypted at rest.");
    return;
  }
  if (host.endsWith("aivencloud.com")) {
    console.log(
      "\nThis is an Aiven database. Aiven encrypts the whole storage volume itself, so the InnoDB-level" +
        "\nflags above can read 'not encrypted'. Nothing to configure here; see docs/guides/database-encryption.md.",
    );
    return;
  }
  console.log("\nNOT FULLY ENCRYPTED. Follow docs/guides/database-encryption.md.");
  process.exitCode = 1;
}

main()
  .catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`Encryption check failed: ${message}`);
    if (message.includes("PROCESS")) console.error("The DB user needs the PROCESS privilege to read encryption status.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
