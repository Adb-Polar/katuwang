# Plan: Seed 10 demo admin accounts

## Context
The user wants 10 admin logins for testing/the defense: `demoadmin1@katuwang.test` … `demoadmin10@katuwang.test`, all with password `Katuwang_007`. There is an existing single-account seeder (`scripts/seed-super-admin.ts`, run via `pnpm seed:super-admin`) and the in-app admin creation route (`src/app/api/admin/admins/route.ts`) that define how an admin row should look; the new script follows both. Running it writes to a database, which the project rules say needs confirmation, so it is dry-run by default like `prisma/seedDefenseDemo.ts`.

## New file: `scripts/seed-demo-admins.ts`
- Imports: `prisma` (`../src/lib/prisma`), `generateAnonymousId` (`../src/lib/idGenerator`), `hashPassword` (`../src/lib/password`, bcrypt cost 12 — same as the app).
- Accounts: `demoadmin{1..10}@katuwang.test`, name `Demo` / `Admin {n}`, password `Katuwang_007` (hashed once, reused).
- Row shape copied from the admin-create route: `role: ADMIN` (not SUPER_ADMIN), `status: ACTIVE`, `gradeLevel: GRADE_12`, `section: "ADMIN"`, `consentGiven: true`, `emailVerifiedAt: now` (login requires a verified email), new `ADM-####` from `generateAnonymousId("ADMIN")`.
- Flags (same convention as the defense seed):
  - no flag → dry run: prints which of the 10 would be created vs. updated; writes nothing.
  - `--confirm` → create missing accounts; for an existing email, reset password to `Katuwang_007`, set role ADMIN, status ACTIVE, verified — keeps its existing anonymous ID (re-runnable).
  - `--remove --confirm` → delete the 10 accounts. Each delete runs on its own; an admin that already has history (e.g. audit-log entries, which block deletion) is reported and left in place rather than aborting the rest.
- Refuses to touch an email that belongs to a non-admin account (e.g. a learner) and reports it.
- Prints a summary table (email, ADM id, created/updated/removed) and the password.

## Other edits
- `package.json`: add `"seed:demo-admins": "tsx scripts/seed-demo-admins.ts"`.
- `prisma/SEED_ACCOUNTS.md`: short "Demo admins" section with the emails, password and commands.
- Project rules: plan copied to `docs/plans/demo-admin-seed.md`; `Changes.md` Part 117; `docs/backlog/TOTEST.txt` line (run with `--confirm`, log in as `demoadmin3@katuwang.test`, see the admin portal; re-run is idempotent; `--remove --confirm` cleans up).
- No schema change. Not committed until the user says so.

## Verification
- `pnpm exec tsc --noEmit` and `pnpm lint` clean.
- I can't run it against the user's database from here; the user runs:
  - `pnpm seed:demo-admins` (dry run), then `pnpm seed:demo-admins --confirm`.
  - Log in as any `demoadminN@katuwang.test` / `Katuwang_007` → lands in `/admin`.
