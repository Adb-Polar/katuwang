// Demo admin seed: demoadmin1@katuwang.test … demoadmin10@katuwang.test, all with the same password.
// Dry run by default.
//   pnpm seed:demo-admins                    # show what would change, write nothing
//   pnpm seed:demo-admins --confirm          # create missing accounts, reset existing ones
//   pnpm seed:demo-admins --remove --confirm # delete the demo admins
import { Prisma } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { generateAnonymousId } from "../src/lib/idGenerator";
import { hashPassword } from "../src/lib/password";

const COUNT = 10;
const PASSWORD = "Katuwang_007";
const EMAILS = Array.from({ length: COUNT }, (_, i) => `demoadmin${i + 1}@katuwang.test`);

type Existing = { id: string; email: string; anonymousId: string; role: string };
type Row = { email: string; id: string; result: string };

/** Same shape as an admin created from the admin portal (src/app/api/admin/admins/route.ts). */
function adminFields(passwordHash: string) {
  return {
    password: passwordHash,
    role: "ADMIN" as const,
    status: "ACTIVE" as const,
    gradeLevel: "GRADE_12" as const,
    section: "ADMIN",
    consentGiven: true,
    emailVerifiedAt: new Date(),
  };
}

async function seed(existingByEmail: Map<string, Existing>, confirm: boolean): Promise<Row[]> {
  const passwordHash = confirm ? await hashPassword(PASSWORD) : "";
  const rows: Row[] = [];

  for (const [index, email] of EMAILS.entries()) {
    const existing = existingByEmail.get(email);

    if (existing && existing.role !== "ADMIN") {
      // Never turn a learner/tutor into an admin, or demote a super admin.
      rows.push({ email, id: existing.anonymousId, result: `skipped: account is ${existing.role}` });
      continue;
    }

    if (!confirm) {
      rows.push({ email, id: existing?.anonymousId ?? "(new)", result: existing ? "would reset" : "would create" });
      continue;
    }

    if (existing) {
      await prisma.user.update({ where: { id: existing.id }, data: adminFields(passwordHash) });
      rows.push({ email, id: existing.anonymousId, result: "reset" });
    } else {
      const created = await prisma.user.create({
        data: {
          ...adminFields(passwordHash),
          anonymousId: await generateAnonymousId("ADMIN"),
          firstName: "Demo",
          lastName: `Admin ${index + 1}`,
          email,
        },
        select: { anonymousId: true },
      });
      rows.push({ email, id: created.anonymousId, result: "created" });
    }
  }
  return rows;
}

async function remove(existingByEmail: Map<string, Existing>, confirm: boolean): Promise<Row[]> {
  const rows: Row[] = [];
  for (const email of EMAILS) {
    const existing = existingByEmail.get(email);
    if (!existing) {
      rows.push({ email, id: "-", result: "not found" });
    } else if (existing.role !== "ADMIN") {
      rows.push({ email, id: existing.anonymousId, result: `skipped: account is ${existing.role}` });
    } else if (!confirm) {
      rows.push({ email, id: existing.anonymousId, result: "would remove" });
    } else {
      try {
        await prisma.user.delete({ where: { id: existing.id } });
        rows.push({ email, id: existing.anonymousId, result: "removed" });
      } catch (error) {
        // An admin with history (audit-log entries, reviews) can't be deleted without losing that record.
        const blocked = error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
        if (!blocked) throw error;
        rows.push({ email, id: existing.anonymousId, result: "kept: has admin history (suspend it from the admin portal instead)" });
      }
    }
  }
  return rows;
}

async function main() {
  const confirm = process.argv.includes("--confirm");
  const removing = process.argv.includes("--remove");

  const existing = await prisma.user.findMany({
    where: { email: { in: EMAILS } },
    select: { id: true, email: true, anonymousId: true, role: true },
  });
  const existingByEmail = new Map(existing.map((u) => [u.email, u]));

  const rows = removing ? await remove(existingByEmail, confirm) : await seed(existingByEmail, confirm);
  console.table(rows);

  if (!confirm) {
    console.log("Dry run: nothing written. Add --confirm to apply.");
  } else if (!removing) {
    console.log(`Log in as any demoadminN@katuwang.test with password ${PASSWORD}.`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
