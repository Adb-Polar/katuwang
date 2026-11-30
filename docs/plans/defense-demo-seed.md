# Defense demo seed

**Goal:** one command that creates a known tutor and learner for a live defense walkthrough.

**Script:** `prisma/seedDefenseDemo.ts`

| Account | Email | Notes |
| --- | --- | --- |
| Tutor | defense.tutor@katuwang.test | Grade 12, Luna. Certified in Chemical Equilibrium and Acid-Base Titrations (SSHS_CHEMISTRY_3). |
| Learner | defense.learner@katuwang.test | Grade 11, Bonifacio. Enrolled in both classes. |

**Classes (both Grade 11, owned by the tutor):**
- Completed class, Chemical Equilibrium. Session 7 days ago. Pre-test 2/5 (40%), post-test 4/5 (80%). Test has 5 tagged questions.
- Scheduled class, Acid-Base Titrations. Session in 3 days. No test, no attempts.

**Usage:**
- Dry run (prints the plan, writes nothing): `pnpm exec tsx prisma/seedDefenseDemo.ts`
- Create: `pnpm exec tsx prisma/seedDefenseDemo.ts --confirm`
- Replace existing demo data: `pnpm exec tsx prisma/seedDefenseDemo.ts --reset --confirm`
- Remove the demo data only: `pnpm exec tsx prisma/seedDefenseDemo.ts --remove --confirm`

**Safety:** writes only when `--confirm` is passed. Refuses to run over existing demo accounts unless `--reset` is passed. `--reset` only removes rows tied to the two demo emails and the `[Defense demo]` questions.

**Not covered yet:** topic requests, appeals, reports, certificates, notifications, auto-match. Add them as separate sections if the defense needs them.

**Status:** written and typechecked. Not yet run against any database.
