# Defense demo runbook

`pnpm seed:defense` sets up the live demo for the thesis defense: one admin, one tutor and one learner, each with data on every portal page and at least one action to do in front of the panel. It runs on top of `pnpm seed:simulate`, which fills the admin analytics with six months of history.

The code is in `prisma/seedDefenseDemo.ts` (writer) and `prisma/defenseDemoData.ts` (the rows, unit-tested in `prisma/__tests__/defenseDemoData.test.ts`).

## Accounts

All demo emails end in `@demo.katuwang.test`, so the script can find and remove exactly its own rows. The password is whatever `DEFENSE_DEMO_PASSWORD` was set to when you seeded. On localhost only, it defaults to `DefenseDemo123!` when the variable is unset.

| Email | Role | Used for |
|---|---|---|
| `demo.admin@` | Super admin | **Main admin.** Super admin so the audit log and the admins page are visible. |
| `demo.tutor@` | Tutor, Grade 12 | **Main tutor** |
| `demo.learner@` | Learner, Grade 12 | **Main learner**, enrolled in the main tutor's classes |
| `demo.admin2@` | Admin | Reviewer on older moderation history |
| `demo.tutor2@` | Tutor, Grade 12 | Owns the open classes the learner joins live; the target of the learner's report |
| `demo.learner2@` … `demo.learner4@` | Learner, Grade 11 | Classmates, so the tutor dashboard has enough paired pre/post results (it needs 3) |
| `demo.pending@` | Learner, pending | Registration to approve live |

Every class is on **Chemistry 3** (a Grade 12 subject).

## Seeding the Render (Aiven) database

Run these from your laptop with `DATABASE_URL` pointing at Aiven (`pnpm db:cloud`). Check the host the script prints before you add `--confirm`.

1. If they have not run yet: `pnpm seed`, `pnpm seed:super-admin` and `pnpm seed:simulate --confirm`.
2. Choose a demo password that isn't in the repo, and keep it out of `.env`:
   ```bash
   export DEFENSE_DEMO_PASSWORD='choose-a-long-password'
   ```
3. Dry run. Nothing is written. Read the warnings it prints.
   ```bash
   pnpm seed:defense
   ```
4. Seed:
   ```bash
   pnpm seed:defense --confirm
   ```

**The day before the defense, run it again** with `--reset --confirm`. This undoes every live action from rehearsals and moves "this week" sessions and open requests in line with the clock. If you must seed earlier, add `--defense-at 2027-01-15T09:00+08:00` (at most 5 days ahead). Open topic requests then stay open until two days after that time.

The script never changes platform settings. It warns when a setting would break a step: matching off, session tests off, a required profile picture, or certification required for new classes.

## Live script

Each step works once per seeding. Run `--reset --confirm` between rehearsals.

### Learner (`demo.learner`)
- **Dashboard:** classes this week, pre/post gain, topics to review, certificates.
- **Take a pre-test:** My classes → the in-progress Acid-Base/Equilibrium class → the session in 2 days → Pre-test.
- **Take a post-test:** same class → the completed Acid-Base Titrations session → Post-test. The pre-test score is already there, so the gain shows straight after.
- **Browse and enroll:** Browse classes or Match → a Separation of Mixtures or Electrochemistry class by another tutor → Enroll. There are no schedule clashes. Separation of Mixtures is also the admin-recommended class in Notifications.
- **Topic requests:** Find tutors → Requests shows open, accepted, enrolled, fulfilled and cancelled requests with history.
- **Certificates, My reports, Notifications, Profile** (verified recovery email, grade-change history).

### Tutor (`demo.tutor`)
- **Dashboard:** learner gain by topic, "Worth re-teaching", hours taught, classes by status.
- **Finish a class:** Classes → the Redox Reactions class whose session was yesterday → Finish class. Certificates are issued to its two learners.
- **Open a session test:** the in-progress class → the session in 9 days → edit the draft test (bank and own questions) → Publish.
- **Accept a request:** Requests → Public → the Chemical Equilibrium request → Accept and create a class.
- **Take a qualification quiz:** Assessments → **Any other topic** → Grade 12 → Chemistry 3 → **Buffer Systems** → Start assessment. (It isn't under "Topics you teach", since no class teaches it.) There are 5 questions and the pass mark is 80%. A pass becomes a pending request for the admin.
- **Also visible:**
  - certified topics (by quiz and manual), a pending and a rejected one;
  - question requests;
  - a suspended class with its pending appeal, and a banned class with its rejected appeal;
  - a cancelled class and a draft class;
  - My reports.

### Admin (`demo.admin`)
- **Dashboard and analytics:** mostly simulated history, plus the demo rows.
- **Approve a registration:** Registrations → `demo.pending`.
- **Approve a certification:** Certifications → Galvanic Cells, from `demo.tutor`, who passed on the second try.
- **Review an appeal:** Class appeals → the suspended Chemical Equilibrium clinic.
- **Resolve a report:** Abuse reports → the learner's no-show report on `demo.tutor2`. There is also a tutor-filed report on a learner.
- **Grade change:** approve `demo.learner2`'s Grade 11 → 12 request.
- **Completion certificates:** one row is FAILED. Use Retry.
- **Also visible:**
  - contact messages, open and handled;
  - chatbot misses, grouped;
  - question requests;
  - topic requests;
  - session tests;
  - the audit log;
  - notifications.

## Removing it

```bash
pnpm seed:defense --remove --confirm
```

This deletes every `@demo.katuwang.test` account and the rows it owns, including anything created during live steps. It also deletes the demo questions (found by their demo author) and the two accounts from the first version of this script (`defense.tutor@` and `defense.learner@katuwang.test`). Simulated, curriculum-seed and real data are untouched. Anonymous IDs and class codes are not reused.

## Good to know

- **Certificate emails go nowhere.** Finishing a class live queues certificate emails to `.test` addresses, which can't be delivered. They end up as FAILED rows in the admin's certificate list. Mail is only logged if no provider is configured.
- **The demo brings its own quiz questions.** The real question bank is imported unreviewed, so the demo adds 20 Chemistry 3 questions written and approved by `demo.admin`. They also show up in the admin question bank.
- **One case blocks removal.** If an admin approves real bank questions while signed in as `demo.admin`, `--remove` stops, because those questions name `demo.admin` as their reviewer. Use your real admin account for real work.
