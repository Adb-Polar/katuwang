/**
 * Pure helpers for `pnpm db:encryption` (scripts/check-db-encryption.ts).
 * They turn the rows the script reads from information_schema into a verdict,
 * so the logic can be tested without a database.
 */

export type TableEncryptionRow = {
  table: string;
  encrypted: boolean;
  /** MariaDB only: a background thread is still encrypting this table. */
  inProgress?: boolean;
};

export type EncryptionVerdict = {
  total: number;
  encrypted: string[];
  inProgress: string[];
  plaintext: string[];
  allEncrypted: boolean;
};

/** Settings that should be ON for the MariaDB setup in docs/guides/database-encryption.md. */
export const REQUIRED_MARIADB_SETTINGS = [
  "innodb_encrypt_tables",
  "innodb_encrypt_log",
  "encrypt_tmp_files",
] as const;

export function summarizeTableEncryption(rows: TableEncryptionRow[]): EncryptionVerdict {
  const encrypted = rows.filter((row) => row.encrypted && !row.inProgress).map((row) => row.table);
  const inProgress = rows.filter((row) => row.inProgress).map((row) => row.table);
  const plaintext = rows.filter((row) => !row.encrypted && !row.inProgress).map((row) => row.table);

  return {
    total: rows.length,
    encrypted,
    inProgress,
    plaintext,
    allEncrypted: rows.length > 0 && encrypted.length === rows.length,
  };
}

/** Returns the names of required settings that are missing or not ON/FORCE. */
export function missingMariaDbSettings(variables: Record<string, string>): string[] {
  return REQUIRED_MARIADB_SETTINGS.filter((name) => {
    const value = variables[name]?.toUpperCase();
    return value !== "ON" && value !== "FORCE";
  });
}
