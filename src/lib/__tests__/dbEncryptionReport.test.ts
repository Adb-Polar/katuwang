import { describe, expect, it } from "vitest";
import { missingMariaDbSettings, summarizeTableEncryption } from "@/lib/dbEncryptionReport";

describe("summarizeTableEncryption", () => {
  it("passes when every table is encrypted", () => {
    const verdict = summarizeTableEncryption([
      { table: "users", encrypted: true },
      { table: "subjects", encrypted: true },
    ]);
    expect(verdict).toMatchObject({ total: 2, plaintext: [], inProgress: [], allEncrypted: true });
  });

  it("fails and names the tables that are still plaintext", () => {
    const verdict = summarizeTableEncryption([
      { table: "users", encrypted: true },
      { table: "audit_logs", encrypted: false },
    ]);
    expect(verdict.allEncrypted).toBe(false);
    expect(verdict.plaintext).toEqual(["audit_logs"]);
  });

  it("does not count a table that is still being encrypted as done", () => {
    const verdict = summarizeTableEncryption([{ table: "users", encrypted: true, inProgress: true }]);
    expect(verdict.allEncrypted).toBe(false);
    expect(verdict.inProgress).toEqual(["users"]);
  });

  it("fails for a database with no tables", () => {
    expect(summarizeTableEncryption([]).allEncrypted).toBe(false);
  });
});

describe("missingMariaDbSettings", () => {
  it("accepts ON and FORCE in any case", () => {
    expect(
      missingMariaDbSettings({ innodb_encrypt_tables: "FORCE", innodb_encrypt_log: "on", encrypt_tmp_files: "ON" }),
    ).toEqual([]);
  });

  it("lists settings that are OFF or missing", () => {
    expect(missingMariaDbSettings({ innodb_encrypt_tables: "OFF", innodb_encrypt_log: "ON" })).toEqual([
      "innodb_encrypt_tables",
      "encrypt_tmp_files",
    ]);
  });
});
