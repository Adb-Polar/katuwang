# Thesis paper accuracy audit (2026-12-12)

This report checks the technical claims in the revised Katuwang thesis paper against the application source code. It only reports findings. It does not change the paper or the app.

## What was audited

| Item | Value |
|---|---|
| Paper | `Adb-Polar/katuwang-thesis-paper`, folder `Revision-2026-12-12/` (`Chapter I.md`, `Chapter III.md`, `Chapter IV.md`, `Chapter V.md`, `Appendix.md`, `images/`), commit at HEAD of the default branch on 2026-12-12 |
| Code | `Adb-Polar/katuwang`, branch `feat/learner-tutor-dashboard-analytics`, commit `cb201c9` (2026-12-10). This was still the newest remote branch on 2026-12-12. |
| Line references | Every `file:line` below points at commit `cb201c9`, not at `develop`. |
| Tests run | `pnpm exec vitest run` on `cb201c9`, and again on `c5f8785` (`origin/fix/bug-batch-2026-12-07`) to trace where the paper's test numbers came from. No live MariaDB test database was available, so the 107 live-database tests were skipped in both runs. |
| Not audited | Chapter II (related literature). Survey results, respondent counts and weighted means are research data. They are marked "Not verifiable from code" and were not re-computed. |

Verdicts: **Accurate**, **Inaccurate**, **Partially accurate**, **Not verifiable from code**. Only problems are listed in detail. Claims that checked out are listed briefly at the end.

## Summary (most serious first)

| # | Chapter / section | Claim (short) | Verdict | Problem |
|---|---|---|---|---|
| 1 | IV 4.3.1, Table 11 (both); V 5.1 | 238 test files, 2,068 test cases | Partially accurate | The numbers are exact for commit `c5f8785`, which comes before the dashboard analytics the paper describes. The audited commit has 246 files and 2,109 cases. |
| 2 | V 5.1 (Objective 3); V 5.3 Rec. 8 | Chatbot "recognizes 35 navigation intents" | Inaccurate | The code has 38 navigation intents and 43 intents in total. |
| 3 | III 3.1.1 (body text) | "MySQL 9.7.0" (twice) | Inaccurate | Table 1 of the same chapter says MySQL 8.4.13. The deployment guide says Aiven MySQL 8. Local development uses MySQL/MariaDB. |
| 4 | IV 4.2.6, Figure 32 caption | Admin dashboard totals include "enrollments" | Inaccurate | The fourth stat card is "Waiting for a decision". The paper's own screenshot shows this too. |
| 5 | IV 4.3.1, Table 11 (second) | 37 end-to-end system tests | Not verifiable from code | There is no end-to-end test code or config in the repository. |
| 6 | III 3.1.1, Table 1 | "bcrypt 6.0.0" | Partially accurate | The app hashes with `bcryptjs` 3.0.3 at cost 12. The native `bcrypt` 6.0.0 package is listed as a dependency but is never imported. |
| 7 | III 3.1.3.3; V 5.1, 5.2 | "The weights … are presented in Chapter IV"; worked example of 35.57 points | Partially accurate | The weights in Chapter V match the code. Chapter IV of this revision has no weights table and no worked example. |
| 8 | I 1.4 Scope; I 1.2 Obj. 2 | Matching considers "tutor availability" | Partially accurate | There is no tutor-availability data. The code scores how well the class's session times fit the learner's preferred time slots. |
| 9 | III 3.1.3.4 | A student's real name is "never shown to other students" | Partially accurate | The `showTutorRealNames` setting lets learners see tutors' real names. Section 3.1.3.2 mentions this, but 3.1.3.4 does not. |
| 10 | I 1.4 Delimitations; V 5.3 Rec. 7 | Tutoring "conducted only within the school premises" | Partially accurate | Classes have an optional `meetingLink` field, and Figure 24's own caption mentions a "meeting link". There is no built-in video conferencing. |
| 11 | IV 4.3.1 | "Each route was tested …" | Partially accurate | Four admin API route files have no tests. |
| 12 | IV 4.3.1, Table 12 | UAT-01 was fixed by "recalibrating the limit" after UAT (Dec 4–5) | Not verifiable from code | The rate-limit code changes are dated Dec 2–3, before the stated UAT dates. A later change through environment variables would not show in git. |
| 13 | III 3.1.1, Table 1 / IV Table 19 | Node.js 24.21.0 | Not verifiable from code | The repository does not pin a Node version. `@types/node` is 20.x. |
| 14 | IV Table 19 | Production uses a "custom student domain (.tech / .me) with managed TLS" | Not verifiable from code | The deployment guide still says the domain name is "TBD". |
| 15 | III 3.2 (Scrum) | Sprints, daily scrums, scrum board, sprint releases | Not verifiable from code | The repo has no issues, milestones or sprint board. The tool list leaves out the AI coding assistant that appears in commit history. |
| 16 | IV 4.2.6, Figure 36 caption | Admins can "download or resend certificate PDFs" | Partially accurate | Resending exists only as "Retry delivery", for certificates whose email failed. |
| 17 | IV 4.2.4, Figure 12 caption | From a tutor's profile, the learner can "report the tutor" | Partially accurate | The Report button appears only if the learner has joined one of that tutor's classes. |
| 18 | Several | Table and section cross-references inside the paper | Not code-related | Duplicate "Table 11", "Table 27" for Table 19, "Section 4.5.1", and Table 17 rows copied from Table 18. See the last section. |

---

## Detailed findings

### 1. Test counts come from an earlier commit than the system the paper describes

- **Paper.** Chapter IV §4.3.1: "all 2,068 test cases in 238 test files passed, with no failed or skipped cases." Table 11 (first) gives the per-area breakdown. Chapter V §5.1: "the system passed all 2,068 automated unit and integration test cases (100.00%)."
- **Code.**
  - Running Vitest on `c5f8785` (`origin/fix/bug-batch-2026-12-07`, 2026-12-08) gives exactly **238 files and 2,068 tests**: 1,961 passed and 107 skipped without a database. The per-area split matches Table 11 to within one file, which may be filed under a different area.
  - On the audited commit `cb201c9` the same command gives **246 files and 2,109 tests**: 2,002 passed, 107 skipped, 0 failed. By area:

    | Area | Files | Tests |
    |---|---|---|
    | Admin API | 38 | 343 |
    | Tutor API | 26 | 281 |
    | Learner API | 13 | 116 |
    | Shared API | 16 | 152 |
    | Auth API | 7 | 91 |
    | `src/lib` | 100 | 915 |
    | UI | 36 | 163 |
    | Scripts | 10 | 48 |

  - The 41 extra tests arrived with the dashboard analytics commits `d0edfe2`…`cb201c9` (2026-12-08 to 2026-12-10), for example `src/lib/analytics/__tests__/learner.test.ts` and `src/lib/analytics/__tests__/tutor.test.ts`.
  - Those commits built what Figures 10 and 23 and Chapter V §5.1 (Objective 4) describe: learner gain by topic, "Worth re-teaching", topics below 75%, and so on. The paper therefore describes features whose tests are not in its reported counts.
  - The 107 live-database tests are the `describe.skipIf(!process.env.TEST_DATABASE_URL)` suites (for example `src/lib/__tests__/enrollmentConcurrency.integration.test.ts:12`). Their count matches the paper. Whether they all passed against a live database could not be checked here.
- **Verdict.** Partially accurate. The counts are real, but they belong to an earlier build.
- **Suggested correction.** Re-run the full suite, including the live-DB suites, on the exact commit the screenshots and Chapter V describe, then update both Table 11s, §4.3.1 and §5.1. Alternatively, state the commit or date the counts were taken from. On `cb201c9` the mocked suite is 246 files and 2,109 cases, of which 107 need a live database. The unit/integration split in the second Table 11 would then also change.

### 2. Chatbot intent count

- **Paper.** Chapter V §5.1: "a rule-based chatbot that recognizes 35 navigation intents and answers questions from a 26-entry FAQ knowledge base." Chapter V §5.3 Rec. 8 repeats "35 navigation intents and 26-entry FAQ knowledge base."
- **Code.**
  - `src/lib/chatbot/intents.ts:14` (`INTENTS`) has **43 intents**:
    - 38 navigation intents (`nav_*`, lines 33–440)
    - 1 class-recommendation intent (`recommend_class`, line 17)
    - 4 small-talk intents (lines 453–491)
  - The count is the same on `c5f8785` and on `develop`.
  - The 26-entry FAQ is correct (`src/lib/chatbot/faq.ts:17`, `FAQ_ENTRIES`).
  - "Rule-based" is correct. Replies are chosen by weighted keyword and pattern scores with a confidence threshold (`src/lib/chatbot/classifier.ts:11-15`). `src/lib/chatbot/types.ts:4-5` says the bot is "deliberately NOT generative", and no LLM is called anywhere.
  - Side note: 12 of the 38 navigation intents are admin-only, but the admin portal does not render the chat widget. `src/app/admin/layout.tsx:83` does not pass `chatbotEnabled` to `PortalLayout` (`src/components/layout/PortalLayout.tsx:368`). In practice the widget reaches learners and tutors only.
- **Verdict.** Inaccurate (intent count). The FAQ count and the rule-based description are accurate.
- **Suggested correction.** "recognizes 38 navigation intents (43 intents including class recommendation and small talk)". If the paper presents the chatbot as available to administrators, say that the widget appears in the learner and tutor portals only.

### 3. MySQL version in the Chapter III text

- **Paper.** Chapter III §3.1.1: "an interface between the application and MySQL 9.7.0 …" and "MySQL 9.7.0 will be utilized as the relational database management system". Table 1 in the same section: "MySQL (production, Aiven cloud) | MySQL 8.4.13".
- **Code.**
  - `prisma/schema.prisma:12` uses `provider = "mysql"` through `@prisma/adapter-mariadb` (`package.json`).
  - `docs/guides/deployment.md:10` gives the production database as "Aiven MySQL 8".
  - `.env.example:5-9` describes local "MySQL/MariaDB" and cloud "Aiven MySQL 8".
  - The live-DB tests target MariaDB. Nothing in the repo refers to MySQL 9.
  - The exact patch level 8.4.13 is a server-side fact and cannot be checked from code.
- **Verdict.** Inaccurate. The text contradicts Table 1 and the deployment docs.
- **Suggested correction.** Replace "MySQL 9.7.0" with the production version in Table 1 (MySQL 8.x on Aiven). Also mention that local development and integration testing used MySQL/MariaDB, as Table 19 already does.

### 4. Figure 32 caption: admin dashboard stat cards

- **Paper.** Chapter IV §4.2.6, Figure 32: "It presents platform-wide totals for learners, tutors, scheduled classes, and enrollments …"
- **Code.** `src/app/admin/page.tsx:56-59` renders four stat cards: Learners, Tutors, Scheduled classes, and **Waiting for a decision** (the sum of the review queues). There is no enrollments total on the dashboard. Enrollment appears only as the "enrollments over time" chart (`src/components/admin/ReportsView.tsx:31`). The paper's screenshot (`images/image29.png`) also shows "Waiting for a decision".
- **Verdict.** Inaccurate.
- **Suggested correction.** "…totals for learners, tutors and scheduled classes, a count of items waiting for an administrator's decision, a 'Needs attention' list …". The rest of the caption (the charts and the report generator) is correct.

### 5. 37 end-to-end system tests

- **Paper.** Chapter IV §4.3.1, Table 11 (second): "System testing (end-to-end workflows) | 37 | 37 | 0 | 100.00%". The text says "The 37 end-to-end system tests were run in a web browser on the same version of the code."
- **Code.** The repository has no end-to-end tests: no `*.spec.ts`, no Playwright or Cypress config, and nothing under `docs/testing/` that lists 37 cases. `docs/testing/qa-iso-25010-checklist.md` is a blank manual QA checklist with 78 items.
- **Verdict.** Not verifiable from code.
- **Suggested correction.** If these were manual browser scenarios, say so and put the scenario list and results in an appendix. Also name the commit they were run on (see finding 1). Do not describe them as automated unless the test code is added to the repository.

### 6. bcrypt library and version

- **Paper.** Chapter III Table 1: "bcrypt | 6.0.0". §3.1.3: "bcrypt was chosen for Katuwang". Chapter I §1.4 and Table 9 NFR-01 also say bcrypt.
- **Code.**
  - Hashing is in `src/lib/password.ts:1` (`import bcrypt from "bcryptjs"`) and `src/lib/password.ts:4` (`BCRYPT_COST = 12`). `bcryptjs` resolves to 3.0.3 (`package.json:42`, `pnpm-lock.yaml:4416`).
  - The native `bcrypt` package (`package.json:41`, 6.0.0) is declared but nothing in `src/`, `scripts/` or `prisma/` imports it.
  - The seed script hashes at cost 10 (`scripts/seed-super-admin.ts:15`).
  - Argon2 is not used anywhere. The paper says the same, so that part is accurate.
- **Verdict.** Partially accurate. The algorithm (bcrypt) is correct. The library and version in Table 1 are not the ones in use.
- **Suggested correction.** Table 1: "bcryptjs | 3.0.3 (bcrypt algorithm, cost factor 12)". Optionally give the cost factor in §3.1.3, since the section explains why an adjustable cost factor matters.

### 7. Matching weights and the worked example are missing from Chapter IV

- **Paper.** Chapter III §3.1.3.3: "The weights used in the developed system are presented in Chapter IV." Chapter V §5.1 gives the weights and says "In the worked example, a matching class scored 35.57 points". §5.2 Conclusion 2 says "The scoring was demonstrated step by step in a worked example (35.57 points)".
- **Code.** The weights in Chapter V match `src/lib/matching.ts:6-18` exactly:
  - topic match 10 per topic
  - certified topic 5 per topic
  - schedule fit up to 6, scaled by the share of upcoming sessions that fall in a preferred slot
  - grade fit: exact 6, adjacent 3, any 2, none 0
  - next session soon: up to 2, decaying over 14 days

  The hard filters in Chapter III also match: `src/lib/matching.ts:124-134`, plus the schedule-clash filter in `src/app/api/learner/match/route.ts:75`. A total of 35.57 is possible under these weights, for example 2 topics (20) + 1 certified topic (5) + full schedule fit (6) + adjacent grade (3) + soonness 1.57. However, the Chapter IV in `Revision-2026-12-12/` has no weights table and no worked example.
- **Verdict.** Partially accurate. The weights are correct. The cross-references point to content that is not in this revision.
- **Suggested correction.** Add the weights table and the worked example back to Chapter IV (for example under §4.2.4, Auto Match), or point §3.1.3.3 and Chapter V to wherever they now live. When describing schedule fit, say it scales with the share of upcoming sessions that fit, not with the number of sessions.

### 8. "Tutor availability" in matching

- **Paper.** Chapter I §1.4: "a weighted scoring algorithm that considered subject expertise, specific topics, grade level compatibility, and tutor availability". §1.2 Objective 2: "based on subject, specific topics, grade level and availability."
- **Code.** The schema has no tutor-availability model (`prisma/schema.prisma` contains no `availab*` field). Availability is matched by comparing the **class's scheduled session times** with the **learner's preferred time slots** (`src/lib/matching.ts:94-100`, `139-141`). Topic requests also carry the learner's preferred times.
- **Verdict.** Partially accurate.
- **Suggested correction.** "…grade level compatibility, and schedule fit between the class's sessions and the learner's preferred times". Objective 2's wording ("availability") is fine if that is how the paper defines it.

### 9. Displayed-name policy: real names can be shown

- **Paper.** Chapter III §3.1.3.4: "a student's real name, email address, and Learner Reference Number (LRN) were never shown to other students."
- **Code.**
  - `src/lib/settings.ts:24` defines `showTutorRealNames: false` (off by default).
  - When an administrator turns it on, learners see tutors' real names and can search by name. See `src/app/api/search/route.ts:131`, `src/app/api/learner/tutors/route.ts:20` and `src/components/learner/TutorBrowser.tsx:96`.
  - Learners' names are never shown to tutors. Email and LRN are never shown to peers.
  - The ID format and the counter logic are accurate (`src/lib/idGenerator.ts:10-40`): TUT/STU/ADM, four-digit zero padding, an atomic upsert-increment, and a collision re-check for ADM IDs only.
- **Verdict.** Partially accurate. §3.1.3.2 states the exception correctly, but §3.1.3.4 contradicts it.
- **Suggested correction.** Add to §3.1.3.4: "…unless an administrator turns on the setting that shows tutors' real names to learners. Learners' names are never shown to tutors."

### 10. "Only within the school premises" and meeting links

- **Paper.** Chapter I §1.4 Delimitations: "…as tutoring activities were conducted only within the school premises." Chapter V Rec. 7: "…instead of only on school premises."
- **Code.** Classes have an optional `meetingLink` (`prisma/schema.prisma:199`). The class form collects it (`src/components/tutor/ClassScheduleFields.tsx:71`, `146`), and the paper's own Figure 24 caption says "sets the location or meeting link". There is no built-in video conferencing, so Rec. 7 is accurate on that point.
- **Verdict.** Partially accurate.
- **Suggested correction.** "Tutoring was intended to take place on school premises. A class may include an external meeting link, but the platform has no built-in video conferencing."

### 11. "Each route was tested"

- **Paper.** Chapter IV §4.3.1: "Integration tests covered the API route handlers of every portal. Each route was tested for normal use, rejected input, sign-in and role checks, and business rules."
- **Code.** Of the 115 `route.ts` files, these four have no test that imports them:
  - `src/app/api/admin/assessment-attempts/route.ts`
  - `src/app/api/admin/assessment-questions/coverage/route.ts`
  - `src/app/api/admin/question-requests/route.ts`
  - `src/app/api/admin/subjects/[id]/topics/route.ts`

  The framework routes `auth/[...nextauth]` and `uploadthing` are also untested directly, but `uploadthing/core.ts` has its own test.
- **Verdict.** Partially accurate.
- **Suggested correction.** "Integration tests covered the API route handlers of every portal, testing each covered route for…". Alternatively, add tests for these four routes before claiming full coverage.

### 12. UAT-01 rate-limit fix timing

- **Paper.** Chapter IV §4.3.1 and Table 12: UAT-01 appeared during UAT and was fixed "by recalibrating the limit". §4.4 dates the end-user evaluation to December 4 and 5, 2026.
- **Code.**
  - Per-device registration limits with a looser per-IP ceiling came in `1c296c4` (2026-12-02, Changes Part 118).
  - The fix stopping blocked retries from using up the network limit came in `eb4ba65` (2026-12-03, Part 119).
  - Current limits are in `src/lib/rateLimitRules.ts:23-24`: 5 per device and 100 per IP, per hour. They can be overridden with `RATE_LIMIT_REGISTER_*` environment variables.
  - No rate-limit code changed after December 3.
- **Verdict.** Not verifiable from code. If the recalibration was done by changing environment variables on Render, it would leave no trace in git.
- **Suggested correction.** Check the dates. If the defect happened at an earlier session (for example a pilot before December 2), give that date. If it was fixed through environment variables, say "by raising the per-network registration limit through configuration".

### 13. Node.js 24.21.0

- **Paper.** Chapter III Table 1: "Node.js | 24.21.0". Table 19 also gives Node.js 24.21.0 for development.
- **Code.** There is no `engines` field in `package.json`, no `.nvmrc` and no `.node-version`. `@types/node` is `^20` (`package.json:63`, resolved 20.19.43), and the Oracle fallback in `docs/guides/deployment.md` mentions Node 20. The Render runtime version is set in the Render dashboard, not in the repo.
- **Verdict.** Not verifiable from code.
- **Suggested correction.** Confirm the version on the developer machines and on Render. If they differ, list both, for example "Node.js 24.x (development); Render default (production)".

### 14. Production domain

- **Paper.** Chapter IV Table 19: "Custom student domain (.tech / .me) with managed TLS".
- **Code.** `docs/guides/deployment.md:33` says "`katuwang.tech` or `katuwang.me` (final name TBD)". The "Current setup (as built)" table (`docs/guides/deployment.md:9`) lists only the Render service `katuwang-dev-test`, which serves TLS on `*.onrender.com`.
- **Verdict.** Not verifiable from code.
- **Suggested correction.** Give the actual production URL or domain. If no custom domain was set up, write "Render-provided `onrender.com` subdomain with managed TLS".

### 15. Scrum process and development tools

- **Paper.** Chapter III §3.2–3.2.8 describes a product backlog with assignees, sprint planning, a digital scrum board, daily scrums, sprint releases and retrospectives. §3.1.1 lists Git, GitHub, Chrome, VS Code and Figma as development tools.
- **Code / repo history.**
  - The history has 345 commits from 2026-06-11 to 2026-12-10.
  - The GitHub repository has 4 pull requests, 0 issues and 0 milestones.
  - Only two artifacts mention sprints: the commit "docs: sprint/feature-status report snapshot for 2026-09-06" (`382e70b`), and the `todo-cleanup-sprint` plan with its "chunks" (`7db5da5`, 2026-09-01).
  - The scrum board, assignees and meetings are not recorded in this repository.
  - 147 commit messages carry a `Co-Authored-By: Claude` trailer, so an AI coding assistant was used during development. The paper's tool list does not mention it.
- **Verdict.** Not verifiable from code.
- **Suggested correction.** Cite where the backlog and board were kept (for example a spreadsheet or a Trello/Jira board), or put examples in an appendix. Consider listing the AI coding assistant among the development tools in §3.1.1 / Table 1, in line with your institution's disclosure rules.

### 16. Figure 36 caption: "resend certificate PDFs"

- **Paper.** Chapter IV, Figure 36: "…and download or resend certificate PDFs."
- **Code.** `src/components/certificates/CertificateList.tsx:46-47` offers "Download PDF". `src/components/certificates/CertificateList.tsx:75` shows a "Retry delivery" button only when `emailStatus === "FAILED"`. There is no general resend. The filters in the caption (certificate ID, subject, class code, date) are accurate (lines 54–58).
- **Verdict.** Partially accurate.
- **Suggested correction.** "…download certificate PDFs, and retry email delivery for certificates whose email failed."

### 17. Figure 12 caption: reporting a tutor

- **Paper.** Chapter IV, Figure 12: "From this page, the learner can request a topic directly from the tutor or report the tutor."
- **Code.** `src/app/learner/tutors/[tutorId]/page.tsx:85-86`: "A learner may only report a tutor whose class they have joined". The Report button appears only in that case (line 216).
- **Verdict.** Partially accurate.
- **Suggested correction.** "…or, if the learner has joined one of the tutor's classes, report the tutor."

### 18. Internal cross-reference problems (not code-related)

These do not depend on the code, but they affect the claims above and are listed so the team can fix them in the same pass. No survey number or weighted mean is questioned here.

- **Chapter IV §4.3.1.** Two tables are numbered "Table 11". The text says "As reported in Table 10, all 2,068 test cases…" and "add up to the 2,068 cases in Table 10". Table 10 is the traceability table. These should refer to the first test table.
- **Chapter IV §4.5.** "Table 27 contrasts…" refers to the table captioned Table 19.
- **Chapter IV §4.1.** "Table 10 traces these requirements back to the problems in Table 8". Table 8 is the respondent profile. Problem codes P1–P8 are not defined anywhere in the chapter.
- **Chapter IV §4.1.** The opening paragraph repeats the §4.2 overview (landing page, portals, 4.2.1–4.2.9) before the needs-assessment content.
- **Chapter IV Table 17.** It is labelled "Item-level results of the evaluation form (n = 7)" and the text describes 30 items with codes A1–F3 (for example A4 and B2 at 4.43, C4 at 3.14). The table rows, however, are word-for-word the 26 end-user statements and values of Table 18. The practitioner item table seems to have been replaced by a copy.
- **Chapter V §5.2 Conclusion 1.** It cites "the tests reported in Section 4.5.1". Testing is in §4.3.1. The chapter also has a §5.3 but no numbered §5.2 heading.
- **Chapter V §5.1 / §5.2.** Both refer to a "worked example (35.57 points)" that is not in Chapter IV (see finding 7).

---

## Claims checked and found accurate

| Claim | Evidence |
|---|---|
| Next.js 16.2.12, React 19.2.4, TypeScript 5.9.3, Tailwind CSS 4.3.0, DaisyUI 5.6.13, Prisma 7.8.0, NextAuth.js 4.24.15, Zod 4.4.3, Recharts 3.10.1, UploadThing 7.7.4, Vitest 4.1.11 (Table 1, Table 19) | `package.json:46-75` and resolved versions in `pnpm-lock.yaml` (importer section, lines 26+) |
| Four roles: Super Administrator, Administrator, Student Tutor, Student Learner (III §3.1.3.2) | `prisma/schema.prisma:659-664` |
| Role checks twice: edge middleware for portal pages, plus a session/role check in protected API routes | `src/proxy.ts:26-45`; `src/lib/serverSession.ts:11-23` (used by every protected route; `requireAdminSession` / `requireSuperAdminSession` in `src/lib/permissions.ts`) |
| Account re-read on each protected request, so suspension or a role change takes effect immediately | `src/lib/serverSession.ts:15-23` re-reads the user on every API/page call. The edge proxy alone re-syncs only every 5 minutes (`src/lib/auth.ts:17`, `162-175`). The paper's wording ("on each protected request, the server…") holds for server-side checks. |
| Super Administrator-only: admin accounts, audit log (view and export), catalog migration | `src/app/api/admin/admins/route.ts:7`; `src/app/api/admin/audit-log/route.ts`; `src/app/api/admin/certifications/migrate-catalog/route.ts:12`; `src/components/admin/ReportsView.tsx:26` |
| Anonymous IDs TUT/STU/ADM-XXXX from an atomic counter, with an ADM collision re-check | `src/lib/idGenerator.ts:10-40`; `src/lib/registration.ts:70` |
| Matching filters (subject, published, full, no upcoming session, format, no topic overlap, schedule clash) and weights | `src/lib/matching.ts:6-18`, `124-157`; `src/app/api/learner/match/route.ts:75` |
| Chatbot is rule-based, has a 26-entry FAQ, falls back when unsure, and reuses the matching engine for recommendations | `src/lib/chatbot/classifier.ts:11-15`, `89`; `src/lib/chatbot/faq.ts:17`; `src/lib/chatbot/recommend.ts` (calls `rankMatches`) |
| Admin chatbot page lists unanswered questions grouped by frequency (Figure 42) | `src/lib/chatbot/misses.ts:4-18` |
| Admin dashboard has seven charts: enrollments over time plus six breakdowns, each filterable (V §5.1) | `src/components/admin/ReportsView.tsx:31`, `48-53`; `src/components/admin/analytics/EnrollmentAnalytics.tsx:30` |
| Tutor dashboard contents (Figure 23, V §5.1) | `src/app/tutor/page.tsx:168-275` (average learner gain, hours this month, learners enrolled, open class requests, week view, learner gain by topic, "Worth re-teaching", classes card, enrollments by month, hours per week) |
| Learner dashboard contents and the 75% review threshold (Figure 10, V §5.1, §5.2) | `src/app/learner/page.tsx:85-178`; `src/lib/analytics/constants.ts:4` (`WEAK_SCORE_THRESHOLD = 75`) |
| Learner "My Progress" with a PDF/CSV report; tutor class and summary reports in PDF/CSV (I §1.4, FR-07) | `src/components/learner/MyProgressView.tsx:116`; `src/app/api/tutor/report/route.ts:11-37`; `src/components/reports/ReportDownloadButtons.tsx:75` |
| Six-digit email verification code (Figure 8) | `src/lib/validations/emailVerification.ts:6` |
| Learner sign-up fields and the guardian consent requirement (Figure 6) | `src/lib/validations/auth.ts:11-40` |
| Accepting a topic request creates a class (Figure 28) | `src/app/api/tutor/topic-requests/[id]/accept/route.ts:220` |
| Platform settings toggles (Figure 49), including auto-certification (Figure 29) | `src/components/admin/PlatformSettingsForm.tsx:17-65` |
| Audit log columns: action, target, admin, reason, time (Figure 50) | `src/components/admin/AuditLogTable.tsx:119-123` |
| Landing page four-step process (Figure 4) | `src/components/landing/LandingPage.tsx:7-10` |
| Email over Brevo or Resend (HTTPS), optional SMTP, and a logged notice when unconfigured (Table 19) | `src/lib/mail.ts:7-15`, `119` |
| Render Web Service running `next start` with the certificate worker; free tier sleeps after 15 minutes (Table 19, V Rec. 4) | `docs/guides/deployment.md:9-20`, `55`; `scripts/render-start.mjs:14-19`; `scripts/process-certificates.ts:5-15` |
| Managed MySQL-compatible cloud database; settings read from environment variables | `docs/guides/deployment.md:10`; `.env.example` |
| 39 database entities (IV §4.2.9) | 39 `model` blocks in `prisma/schema.prisma` |
| UploadThing stores profile pictures only; no learning-material upload (I §1.4, V Rec. 6) | `src/app/api/uploadthing/core.ts:14` (`image`, 2 MB, 1 file) |
| No PWA (V Rec. 9), no LLM chatbot (V Rec. 8), no built-in video conferencing (V Rec. 7) | No web manifest or service worker in `public/` or `src/app`; no LLM SDK or API call in `src/lib/chatbot`; no video SDK in `src` |
| 107 tests run against a live MariaDB database (count only) | 107 tests in `*.integration.test.ts` suites gated by `TEST_DATABASE_URL` |
