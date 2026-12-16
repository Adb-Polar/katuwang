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
| `pnpm seed:simulate --confirm` | Six months of simulated use: `sim.tutor.001…030@` and `sim.learner.001…150@sim.katuwang.test` with classes and everything around them (below) | `Katuwang_007` |

Flags:
- `seed:demo-admins`: with no flag it does a dry run. `--confirm` creates missing accounts and resets existing ones. `--remove --confirm` deletes them, but keeps any admin that has history.
- `seedDefenseDemo.ts`: with no flag it does a dry run. `--reset --confirm` replaces the demo data. `--remove --confirm` removes it.

The defense demo creates:
- A completed Chemical Equilibrium class with a closed pre-test and post-test: 40% before, 80% after.
- A scheduled Acid-Base Titrations class.

It does not create topic requests, appeals, reports, certificates or notifications.

### Simulated history (`pnpm seed:simulate`)

Makes the database look like Katuwang has been in use for about six months, so dashboards, analytics and admin queues have something in them. It needs the catalog (`pnpm seed`) and an active admin (`pnpm seed:super-admin`). With the question bank (`pnpm seed:questions`) it also builds pre/post tests and qualification quizzes; without it those parts are skipped.

| What | Roughly |
|---|---|
| Tutors / learners | 30 / 150 (Grades 9–12 tutors, Grades 7–12 learners). Sign-ups spread over the six months; a few are pending, one tutor is suspended and one learner declined. |
| Certifications | 2–5 certified topics per active tutor, each backed by a passed qualification quiz (some failed once first), plus a few pending or rejected requests. |
| Classes | 120 on certified topics at or below the tutor's grade, 1–4 weekly sessions each. Past ones are completed, a few are cancelled, the next three weeks are scheduled. |
| Enrollments | About 500–600, same-grade learners only, never over capacity, about 5% withdrawn. |
| Session tests | Closed pre/post tests on about 70% of completed sessions, with learner attempts. Post-test scores average 15–25 points higher. |
| Topic requests | 80: fulfilled or enrolled (linked to the class a tutor opened for it), open, expired and cancelled, with history. |
| Reports | 12 against tutors, classes and learners; most resolved or dismissed by the first admin. |
| Notifications | About 2,000 of the kinds the app sends (enrollments, tests opening, classes completed, requests, reviewed reports); most older ones are read. |

It creates no completion certificates (those need the PDF worker and would email the fake addresses), audit-log entries or contact messages.

Flags: with no flag it prints the plan and writes nothing. `--confirm` writes everything in one transaction, and refuses if simulated accounts already exist. `--reset --confirm` removes them first. `--remove --confirm` removes every simulated account and what it owns; requests by real learners only lose their link to a simulated tutor or class. Anonymous IDs and class codes are reserved from `id_counters` and never reused, so real sign-ups continue after them.

## Older demo accounts

Older development databases may still have the earlier demo seed accounts. Their password was `password123`:
- Tutors: `maria.santos@`, `jose.reyes@`, `ana.cruz@`, `paolo.garcia@` and `liza.fernandez@katuwang.test`.
- Learners: `juan.delacruz@`, `carla.mendoza@`, `miguel.torres@`, `angela.ramos@`, `kevin.bautista@` and `sofia.villanueva@katuwang.test`.

The current seed does not create these accounts or change their passwords.
