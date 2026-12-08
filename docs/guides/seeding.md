# Seeding data and demo accounts

Every write script below is **dry run by default**, or needs an explicit flag, so you can check what it would do first. Point `DATABASE_URL` at the right database before running any of them (`pnpm db:local`, `pnpm db:cloud`, `pnpm db:status`).

## Curriculum catalog (default seed)

```sh
pnpm seed:curriculum  # preview: 47 subjects, 292 topics, 408 grade associations
pnpm seed             # import (idempotent upserts; keeps historical records)
```

`prisma/seed.ts` imports only the researched catalog in `src/lib/verifiedSubjectCatalog.json`. It creates no accounts or classes. Sources and limits: [curriculum/CURRICULUM_SOURCES.md](../reference/curriculum/CURRICULUM_SOURCES.md).

To rebuild demo classes, tests and requests against the catalog, see [curriculum/CURRICULUM_SEED_REBUILD.md](../reference/curriculum/CURRICULUM_SEED_REBUILD.md) (`pnpm seed:rebuild`).

## Question bank

```sh
pnpm questions:validate        # check the files
pnpm seed:questions --dry-run  # preview
pnpm seed:questions            # append (needs the catalog and an admin first)
```

Imported questions are `UNREVIEWED` until an admin reviews them. Details: [curriculum/QUESTION_BANK.md](../reference/curriculum/QUESTION_BANK.md).

## Accounts

| Command | Creates | Password |
|---|---|---|
| `pnpm seed:super-admin [email] [password]` | One `SUPER_ADMIN`, default `superadmin@katuwang.test` (or `SUPER_ADMIN_EMAIL`) | arg, `SUPER_ADMIN_PASSWORD`, else `password123` |
| `pnpm seed:demo-admins --confirm` | `demoadmin1…10@katuwang.test` (role `ADMIN`) | `Katuwang_007` |
| `pnpm exec tsx prisma/seedDefenseDemo.ts --confirm` | `defense.tutor@katuwang.test` and `defense.learner@katuwang.test`, plus two Grade 11 chemistry classes | `DefenseDemo123!` |

Flags:
- `seed:demo-admins`: with no flag it does a dry run. `--confirm` creates missing accounts and resets existing ones. `--remove --confirm` deletes them, but keeps any admin that has history.
- `seedDefenseDemo.ts`: with no flag it does a dry run. `--reset --confirm` replaces the demo data. `--remove --confirm` removes it.

The defense demo creates:
- A completed Chemical Equilibrium class with a closed pre-test and post-test: 40% before, 80% after.
- A scheduled Acid-Base Titrations class.

It does not create topic requests, appeals, reports, certificates or notifications.

## Older demo accounts

Older development databases may still have the earlier demo seed accounts. Their password was `password123`:
- Tutors: `maria.santos@`, `jose.reyes@`, `ana.cruz@`, `paolo.garcia@` and `liza.fernandez@katuwang.test`.
- Learners: `juan.delacruz@`, `carla.mendoza@`, `miguel.torres@`, `angela.ramos@`, `kevin.bautista@` and `sofia.villanueva@katuwang.test`.

The current seed does not create these accounts or change their passwords.
