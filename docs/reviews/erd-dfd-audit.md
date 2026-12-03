# ERD & DFD Accuracy Audit — 2026-12-03

**Scope:** `docs/reference/erd.md`, `docs/reference/erd.mmd`, and the M01 submission DFDs
(`docs/to-submit/m01-presentation/assets/DFD.md`, `dfd-level0.mmd`, `dfd-level1.mmd` + rendered `.png/.svg`).
**Source of truth:** `prisma/schema.prisma`, `src/app/api/**`, `src/lib/settings.ts`, `src/lib/assessmentConfig.ts`.
**Verdict:** ERD (`erd.md`) **passes**; `erd.mmd` **fails**; DFD **fails** — stale against the build, and it breaks DFD
rules (unbalanced levels, stores that are written but never read).

Severity: **Critical** = factually wrong or breaks a DFD rule a panel will catch · **Major** = missing scope / misleading ·
**Minor** = wording / cosmetic.

---

## 1. ERD

### 1.1 `erd.md` (generated) — matches schema
All 32 models and 17 enums, fields, nullability and relations match `schema.prisma`. No defects found.

### 1.2 `erd.mmd` (raw mermaid copy) — STALE

| # | Sev | Finding |
|---|---|---|
| E1 | Critical | `users` is missing `emailVerifiedAt` (added in Part 72). |
| E2 | Critical | Table `verification_tokens` is missing, along with its relation `verification_tokens }o--\|\| users`. |
| E3 | Critical | Table `class_recommendations` is missing, along with its 3 relations to `tutor_classes`, `users` (learner) and `users` (admin) (Part 75). |
| E4 | Major | `docs/README.md` calls `erd.mmd` "the raw mermaid source alongside" `erd.md`, but the generator writes only `erd.md`, so `erd.mmd` drifts on every schema change. Regenerate it from `erd.md`, or delete it. |

### 1.3 Modelling issues a strict panel may raise (in both ERD files)

| # | Sev | Finding |
|---|---|---|
| E5 | Major | **`subjects` / `topics` are an island.** `subject` / `topic` on `tutor_classes`, `class_topics`, `class_sessions`, `topic_requests`, `topic_request_topics`, `topic_certifications`, `assessment_questions`, `assessment_attempts`, `question_requests` are plain strings with **no FK**, so the ERD shows no relationship from the catalogue to anything. This is deliberate, but it is not 3NF-clean (no referential integrity, and renaming a topic orphans rows). Either log it in `decisions.md` as an accepted denormalisation or draw the logical relationships. |
| E6 | Minor | Derived attributes are stored: `scorePercent` (from `correctCount` / `questionCount`) on `assessment_attempts` and `session_test_attempts`, and `isCorrect` on the attempt items (from `assessment_options.isCorrect`). These are defensible as grading snapshots, but should be labelled as such. |
| E7 | Minor | `reports.targetType` can be derived from whichever of `reportedTutorProfileId` / `classId` is set, and the "exactly one is set" rule is enforced only in the API. |
| E8 | Minor | `audit_logs.targetId` / `targetType` is a polymorphic reference with no FK, so the ERD shows no link from it. Mark it as polymorphic. |
| E9 | Minor | `chatbot_misses.role` repeats `users.role` when `userId` is set. It is justified only for anonymous rows, so document that. |
| E10 | Minor | `class_sessions.topic ∈ class_topics` is enforced in app code only, and the ERD does not show it. |

### 1.4 Stale schema comments (not ERD, found during the check)
- `TopicRequestSlot.day` says "same convention as Availability", but the `Availability` model no longer exists.
- `ChatbotMiss` says "no admin UI in v1", but `/api/admin/chatbot-misses` and `/admin/chatbot` exist.
- `AssessmentQuestion` cites `src/lib/subjectTopics.ts` for topic values; the catalogue is now the `Subject` / `Topic` tables.

---

## 2. DFD

The rendered `.png/.svg` files match the `.mmd` sources, so every defect below is also in the submitted images.

### 2.1 DFD rule violations

| # | Sev | Finding |
|---|---|---|
| D1 | Critical | **Level 0 and Level 1 are unbalanced.** Level 0 has flows that no Level 1 process handles: learner *"profile edits"*, learner *"chatbot messages"* / *"replies"*, and tutor *"class appeals"*. Each Level 0 flow must appear in Level 1. |
| D2 | Critical | **DS9 Class Appeals is never written by a tutor.** Only 2.0 writes DS9 (the outcome). No process takes the tutor's appeal (`/api/tutor/classes/[classId]/appeal`), so the record that the outcome updates has no source. |
| D3 | Critical | **These stores are written but never read:** DS8 (Session Tests) has no `DS8 → 7.0` flow, yet 7.0 returns scores, deltas and results; DS9 has no `DS9 → 2.0` flow, yet 2.0 reviews an appeals queue; DS3 has no `DS3 → 3.0` flow, yet 3.0 changes an existing row. Each store needs an outgoing flow. |
| D4 | Major | **Flows are left out on purpose.** Notifications are written to DS10 by only 3 processes (3.0, 5.0, 6.0); the note says "all processes emit … rest omitted". Leaving flows out on purpose weakens the diagram. Either draw them or move notifications to a Level 2 detail. Also, `dfd-level1.mmd` says "All **seven** processes", while there are eight. |

### 2.2 Factually wrong against the code

| # | Sev | Finding | Evidence |
|---|---|---|---|
| D5 | Critical | **"pass % + attempt limit"** (DS12 → 3.0). There is no attempt limit. The config is `questionCount`, `passPercent` and `minBankSize`. | `src/lib/assessmentConfig.ts`, `settings.ts` `ASSESSMENT_SETTING_KEYS` |
| D6 | Critical | **The certification gate is drawn as always on** ("gated on a CERTIFIED row per topic"; the traceability note says R1 is "the eligibility gate"). It applies only when `requireCertificationForClassCreation` is on, and that setting **defaults to false**. | `settings.ts:19`, `api/tutor/classes/route.ts:128` |
| D7 | Critical | **"account (tutor = PENDING)"** and "approve / decline **tutor** registrations". When `requireRegistrationApproval` is on, **learners and tutors** both land `PENDING`; when it is off (the default), neither does. | `api/register/route.ts`; test "creates a PENDING learner when approval is required" |
| D8 | Critical | **The TopicRequest status lifecycle is credited to the wrong processes.** 6.0 writes "status FULFILLED", but accepting a request sets **ACCEPTED** (6.0). **ENROLLED** is set by enrolment (5.0), and **FULFILLED** is set when the tutor completes the class (4.0). The `5.0 → DS7` and `4.0 → DS7` flows are missing. | `api/tutor/topic-requests/[id]/accept/route.ts:181`, `api/classes/[classId]/enroll/route.ts:78`, `api/tutor/classes/[classId]/route.ts:160` |
| D9 | Major | **"request moderation (hide / remove)"**: the admin sets status to **CANCELLED** or reopens it to **OPEN**. Nothing is hidden or removed. | `api/admin/topic-requests/[id]/route.ts` |
| D10 | Major | **Only 2.0 writes the audit log (DS11).** The admin certification decision (3.0) and admin topic-request moderation (6.0) also write audit rows. | `auditLog` writers in `api/admin/certifications/*`, `api/admin/topic-requests/*` |
| D11 | Major | **Only P1 → Email.** Email *verification* mail (registration + `/api/auth/resend-verification`) is missing from Level 0, Level 1 and the entity table, which mention password reset only. The "account-recovery mail" label is vague: no separate recovery-email flow exists beyond reset. | `api/register/route.ts`, `lib/mail.ts renderVerificationEmail` |
| D12 | Major | **7.0 only reads DS4.** Tutors author their own questions (`origin = TUTOR`, `/api/tutor/questions`), which is a **7.0 → DS4 write**. | schema `QuestionOrigin.TUTOR`, `api/tutor/questions` |
| D13 | Major | **The anonymity claim is absolute** ("never a real name"). The `showTutorRealNames` setting can expose tutor real names. State the condition. | `settings.ts` |
| D14 | Minor | Auto-certification (`autoCertifyOnAssessmentPass`) is not shown, so 3.0 implies that an admin always decides. | `settings.ts` |
| D15 | Minor | Gated processes are incomplete: matching (`matchingEnabled`, which also gates 6.0 accept), registration (`registrationOpen`) and email verification (`requireEmailVerification`) are not mentioned alongside 7.0 / the chatbot. | `settings.ts` |
| D16 | Minor | 4.0 draws a class code from `IdCounter` (DS1), which is an undrawn `DS1 → 4.0` read. | schema `IdCounter` ("CLASS") |

### 2.3 Missing scope (built features with no process or store)

| # | Sev | Missing | Built as |
|---|---|---|---|
| D17 | Critical | **Learner abuse reports.** There is no process and no store. `Report` + `ReportViolation` appear in no DS. | `/learner/reports`, `/api/learner/reports`, `/admin/abuse-reports` (Part 55) |
| D18 | Major | **Admin class recommendations.** `ClassRecommendation` is in no DS. | `/api/admin/classes/[classId]/recommendations` (Part 75) |
| D19 | Major | **The model map leaves out `VerificationToken`** (DS1 lists only `PasswordResetToken`). | Part 72 |
| D20 | Major | **Profile edits and self-service password change.** | `/api/{learner,tutor}/profile`, `/profile/password`, `/api/admin/profile/password` (Part 74) |
| D21 | Major | **Learner progress view** (reads DS8). | `/learner/progress`, `/api/learner/progress` |
| D22 | Minor | **Tutor question requests** (`QuestionRequest`) are filed by the tutor, but no T→ flow names them. Only 2.0 resolves them. | `/api/tutor/question-requests` |
| D23 | Minor | **The chatbot and the global search** (`/api/chatbot`, `/api/search`) appear in Level 0 but are pushed to "Level 2", and no Level 2 exists. | — |

---

## 3. Required fixes (priority order)
1. Regenerate or delete `erd.mmd` (E1–E4).
2. DFD Level 1: add the missing stores (Reports, Class Recommendations) and processes (Reports & Moderation, Profile/Account self-service, or fold them into existing ones), and add the T→appeal and DS→process read flows (D1–D3, D17–D21).
3. Correct the wrong labels: attempt limit, the certification gate condition, PENDING for both roles, the TopicRequest status owners, the moderation verbs, the email flows (D5–D12).
4. Add a note on the setting-gated behaviour, including `showTutorRealNames` (D13–D15).
5. Log the subject/topic string denormalisation in `docs/reference/decisions.md` (E5).
6. Re-render `dfd-level0/1.png/.svg` and the M01 deck/PDF after the fixes.

---

## 4. Resolution (2026-12-03, same day)

| Findings | Fix |
|---|---|
| E1–E4 | Regenerated `erd.mmd` from `erd.md`. It now has the same diagram body (verified by diff). `docs/README.md` now gives the one-line command to refresh it after `prisma generate`. |
| E5 | Downgraded. This was already a recorded decision (decisions.md, "Subjects & topics … Path B"). The claim that a rename leaves orphan rows was wrong: renaming a topic updates every `topic` column. |
| E5–E10 | Logged as intentional in decisions.md, "ERD reading notes". |
| §1.4 | Corrected three stale comments in `schema.prisma` (comments only, no DB change). |
| D1–D23 | DFD rebuilt. Level 1 now has 10 processes and 15 stores (added 9.0 Abuse Reporting, 10.0 Chatbot, DS13 Recommendations, DS14 Reports, DS15 Chatbot Misses). Wrong labels corrected. A setting-gate table was added. The store map covers all 32 models, each once. Level 0 was redrawn with one arrow per direction per entity, so labels don't overlap. Level 1 is split into three readable views (`dfd-level1a/b/c`) generated from the master by `split-level1.py`. All PNG/SVG files were re-rendered. |

### Re-check

A second, independent pass (a fresh reviewer, read-only, given the code and not these findings) found:
- **ERD:** no defects.
- **DFD:** 3 Major and 8 Minor gaps:
  - 2.0 was missing its DS6/DS7 flows for a class ban.
  - 4.0 reopening requests on cancel was not shown.
  - Several notification labels were incomplete.
  - 6.0 was missing its DS1/DS2 flows.
  - "Unread rows" was wrong: the endpoint returns all recent rows.
  - Three Level 0 ↔ 1 balance mismatches.
  - Two documentation nits.
- **decisions.md:** one Major error: deleting an in-use topic deactivates it (200); it does not return 409.

All of these were fixed. Final automated check on `dfd-level1.mmd`:
- 128 flows. Views A + B + C hold the same 128 flows, with none repeated.
- 0 flows without a process at one end.
- 0 stores missing an inbound or outbound flow.
- 0 processes missing an input or output.

**Still open:** the M01 deck (`Katuwang_M01_System-Design-Refinement.pptx/.pdf`) still embeds the old DFD images. Swap in `dfd-level0.png` and `dfd-level1a/b/c.png` before submitting.
