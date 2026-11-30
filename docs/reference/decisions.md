# Decisions & Divergences from the Thesis Reference Doc

The checked-in thesis document (`docs/reference/thesis.md`) is the
academic paper backing this capstone project. It is **not** kept in sync
with implementation decisions made afterward — treat it as a historical
snapshot of the original proposal, not a live spec. This file is the
authoritative record of where the running app has deliberately diverged from
it, and why. Check here before flagging something in that doc as a "missing
feature."

Format: newest first.

---

## Public contact form for reaching an administrator (2026-11-26)

**Decision:** `/contact` and `POST /api/contact` are public. Anyone can send the
administrators a name, a reply email and a message without signing in. Messages are stored in
`contact_messages` and handled in `/admin/contact-messages`; replies go out by email, outside
the app.

**Why:** Requested by the project owner on 2026-11-26. The people who most need to reach an
administrator (suspended, banned, declined, pending, locked out) cannot sign in.

**Implication for agents:** Keep this route public and rate-limited; do not put it behind the
session or the sign-up domain allowlist. It collects a real name and email from the sender by
their own choice, visible to administrators only; never show contact messages in the learner
or tutor portals, and keep sender details out of notifications and audit rows.

## Tutors can report learners (2026-11-26)

**Decision:** Reporting now runs both ways. A tutor can report a learner who has joined one of
their classes (`ReportTargetType.LEARNER`, `Report.reportedLearnerId`). The rules of the
2026-09-10 entry "Learner reports for tutors & classes" carry over unchanged: the reporter
needs a real relationship (an enrollment in one of the tutor's classes), one pending report
per target, admins only resolve or dismiss, and enforcement stays on the Users page.

**Why:** Requested by the project owner on 2026-11-26 ("tutor should be able to report
learners").

**Implication for agents:** The reported learner is never told about a report or who filed
it, and the tutor only ever sees the learner's anonymous ID. New report reasons go in
`src/lib/reportViolations.ts`; append new enum values at the end of `ReportViolationType`.

## Tutor grade level and section are shown to learners (2026-11-26)

**Decision:** The learner-facing tutor profile and the Find Tutors cards always show the
tutor's grade level and section, plus certified subjects, classes offered, sessions
completed and "tutor since". Before this, section was shown only while `showTutorRealNames`
was on.

**Thesis text says otherwise:** double-blind anonymity (RA 10173) — peers see each other by
anonymous ID only; CLAUDE.md says peer-facing queries "should only select `id` and
`anonymousId`".

**Why:** Requested by the project owner on 2026-11-26 ("display the necessary information of
tutors… like their section grade level"). The risk that grade + section can narrow down who
a tutor is was raised and the owner chose to include section anyway.

**Implication for agents:** Grade level and section are allowed in learner-facing tutor
data. Real name, email, contact info, LRN and adviser name are still never exposed; names
remain behind `showTutorRealNames`. Add new tutor-facing-to-learner fields through
`src/lib/tutorPublicFacts.ts`, not ad hoc.

## Audit log is super-admin only (2026-11-26)

**Decision:** Only `SUPER_ADMIN` can read audit-log entries: the page, its API, the CSV/PDF
export scope, the per-user "Recent moderation history" and the "View audit log" links.
Standard admins still write to it through their actions.

**Why:** Project owner, 2026-11-26. The log names which administrator did what.

**Implication for agents:** Guard any new audit-log read with `requireSuperAdminSession()` /
`isSuperAdminRole()`. Do not add audit entries to admin-visible pages.

## Analytics lives on the admin dashboard (2026-11-26)

**Decision:** `/admin` is the single dashboard: stat cards, "Needs attention", then the
analytics charts with period / role / grade / subject filters. `/admin/reports` redirects
there; "Recent activity" was removed from the dashboard.

**Why:** Project owner, 2026-11-26 ("combine dashboard and analytic page", "remove recent
activity").

**Implication for agents:** Do not recreate a separate analytics page or a recent-activity
feed. `GET /api/admin/reports` is the charts' data source; `GET /api/admin/report` (singular)
is the PDF/CSV export.

## Sign-up email domains can be restricted; Google sign-in is deferred (2026-11-26)

**Decision:** Admins can list allowed email domains (`allowedEmailDomains` platform setting,
empty = any). It applies to new registrations and admin invitations, never to existing
accounts. Google sign-in was requested and then explicitly deferred by the owner on the
same day; it is not built.

**Implication for agents:** Do not add an OAuth provider or make `User.password` optional
without a new go-ahead. A Google account cannot supply role, grade level, section or
consent, so a first sign-in would need an onboarding step — design that first.

## Reports are generated on demand, peer reports stay double-blind (2026-11-19)

**Decision:** PDF/CSV reports for all three portals are built per request and never stored (no `GeneratedReport` table). Learner and tutor reports carry anonymous IDs only; the learner report has no class/cohort averages and lists certificates without the tutor's name. Admin exports include real names and emails.
**Thesis text says otherwise:** the thesis describes an analytics dashboard and "Privacy-Safe Reporting — aggregate-only views" but no downloadable reports or exports.
**Why:** user-approved scope (2026-11-19): PDF + CSV, date-range filter, no schema change.
**Implication for agents:** don't add report persistence or cohort averages to peer reports without a new decision; keep `tutorName`/real names out of learner/tutor outputs.

## Email verification checked before PENDING approval (2026-09-14)

**Decision:** In `src/lib/auth.ts` `authorize()`, the (optional,
admin-toggled via `requireEmailVerification`) email-verification check runs
**before** the `PENDING`/`DECLINED` account-status checks. An account that
hasn't confirmed its email sees the `ACCOUNT_UNVERIFIED` sentinel, not
`ACCOUNT_PENDING`, even if both are true.

**Why:** `PENDING` means "an admin still needs to review this" — that
message implies the account is otherwise real and ready, which isn't true
for an address that was never confirmed. Verification is the more
fundamental gate. The setting itself defaults **off** (unlike
`requireRegistrationApproval`'s pattern would suggest defaulting on) because
turning it on retroactively blocks every existing account with a null
`emailVerifiedAt` — an admin should only enable it after confirming that's
safe for the current user base. Seeded accounts (`prisma/seed.ts`) always
get `emailVerifiedAt` set so local/demo logins are unaffected either way.

---

## `ClassRecommendation` is not the chatbot's "recommend classes" feature (2026-09-14)

**Decision:** The admin-initiated "recommend a class to a learner" feature
(`ClassRecommendation` model, `CLASS_RECOMMENDED_BY_ADMIN` notification type,
`POST /api/admin/classes/[classId]/recommendations`) is a separate,
unrelated feature from the learner-facing chatbot's own "recommend classes"
intent (`src/lib/chatbot/recommend.ts`, `rankMatches`), which already
shipped (see `feature-checklist.md`). Both use the word "recommend" but nothing else — the chatbot ranks live classes for a learner who asks; this
feature is admin-initiated and notification-only (no ranking, no
auto-enrollment). Naming stays distinct in code (`ClassRecommendation` vs.
`recommend.ts`/`rankMatches`) specifically so a future read of the schema or
notification types doesn't conflate the two.

---

## Lucide icon set supersedes the no-SVG invariant (2026-09-10)

**Decision:** The app uses `lucide-react` for navigation, row, action, and status
icons (imported in ~70 files). The Fragment Mono letter-tile survives only as the
nav-group glyph (`.kt-ic`).

**Design doc says otherwise:** `design/ROUND-2-CONTEXT.md` invariant #6 ("No
pictographic SVG icons — letter-tiles / text glyphs only") and its "Prohibited
normalisation" section both ban an SVG icon set. That invariant is now marked
SUPERSEDED in place.

**Why:** ROUND-2's own "Open issues carried into Round 2 verification" flagged the
letter-tiles as a placeholder — "decide keep-letters vs. icon-font vs. CSS icons
(no SVG) at implementation." Lucide was chosen at implementation for legibility
and coverage; the decision was just never written down. Recorded now per the
`CLAUDE.md` rule.

**Implication for agents:** Lucide icons are fine to use and add. Do not "restore"
letter-tiles for row/action icons. Keep icons decorative (`aria-hidden`) with a
real text label alongside.

---

## Live palette supersedes `docs/reference/theme.md` (2026-09-10)

**Decision:** The authoritative theme is the `@plugin "daisyui/theme"` block in
`src/app/globals.css`. `docs/reference/theme.md` has been retired to a pointer at
that block.

**Doc said otherwise:** the old `theme.md` documented an earlier palette
(`--color-primary: oklch(69% 0.17 162.48)` bright emerald, `--color-secondary:
oklch(0% 0 0)` pure black, `--color-accent: oklch(62% 0.265 303.9)` vivid violet).
The shipped palette is muted deep teal / ube violet / marigold gold
(`oklch(40% 0.09 174)` / `oklch(48% 0.16 300)` / `oklch(76% 0.14 80)`). Anyone
building from the old file got the wrong colours.

**Why:** the palette was retuned during implementation (warm-neutral surfaces,
role colours pulled apart in hue so gold and orange-red don't collide) and
`theme.md` was never regenerated. One source of truth is `globals.css`.

**Implication for agents:** read colour tokens from `src/app/globals.css`, never
from `theme.md`. The `--kt-*` derived tokens (tints, badge text, muted/faint)
live in the same file just below the theme block.

---

## Learner reports for tutors & classes (2026-09-10)

**Decision:** Learners can now report a tutor or a class for admin review. Scope
choices, locked with the project owner:

- **Relationship-gated.** A learner may report a tutor only if they are/were
  enrolled in one of that tutor's classes, and may report a class only if
  enrolled in it. Prevents drive-by spam reports; enforced in
  `POST /api/learner/reports` (403 otherwise) and mirrored in the UI (the
  "Report" button is hidden without the relationship).
- **Both targets get a checklist + "Other".** `ReportViolationType` enum with
  per-target option sets in `src/lib/reportViolations.ts`; "Other" requires a
  10+ char message.
- **Admin review is Resolve / Dismiss + note only.** The `/admin/abuse-reports`
  queue does **not** suspend or ban anyone. Any enforcement is still done from
  `/admin/users` or `/admin/classes`. Keeps the report a routing/tracking
  record, not a second enforcement surface.
- **Data model:** one `Report` table with `targetType` + a nullable
  `reportedTutorProfileId` **or** `classId` (exactly one, enforced in the API),
  and a `ReportViolation` child table for the ticked items (3NF, mirrors
  `ClassTopic`).

**Thesis text says otherwise:** the proposal doc does not describe a
learner-initiated reporting flow at all — this is an addition, not a
contradiction. Logged here because it's a moderation-scope decision future
agents should not re-litigate (e.g. "add inline ban to the report queue").

**Implication for agents:** enforcement lives on the Users/Classes pages, not
the report queue. Don't add account/class status mutations to
`PATCH /api/admin/abuse-reports/[reportId]`.

## "Topic request" is called "Class request" in the UI (2026-09-06)

**Decision:** All learner/tutor/admin-facing copy now says **"class request"**
instead of "topic request" (headings, nav labels, page titles, help/FAQ/chatbot
text, notification subtitles). A learner posts a *class request*; a tutor
accepts it to create a class.

**Unchanged:** the data model and code (`TopicRequest`, `TopicRequestTopic`,
`TopicRequestSlot`, `directedTutorProfileId`), the API routes
(`/api/tutor/topic-requests`, `/api/admin/topic-requests`), the page routes
(`/tutor/requests`, `/admin/topic-requests`, `/learner/requests`), and the
`docs/` that describe the implementation. Only user-visible strings changed.

**Why:** "topic request" tested as confusing next to the Assessment module's
per-topic language — learners read it as "requesting a topic be added". What
they actually get is a class, so the label now matches the outcome.
`fixes.txt` Redesign→General ("Rename Topic request to class request").

**Implication for agents:** when adding UI copy for this feature, say "class
request". Keep using `TopicRequest*` in code. Don't rename routes/models.

---

## Grade level is self-service on the profile page (2026-09-06)

**Decision:** A learner or tutor can change their own **grade level** (and
section) from `/{role}/profile`. `PATCH /api/{learner,tutor}/profile` accepts
`gradeLevel` (`z.nativeEnum(GradeLevel)`), and `ProfileEditForm` exposes it as
a `<select>`.

**Earlier note said otherwise:** `CLAUDE.md` and the profile copy said "Name,
email, and grade level changes require an administrator." Name and email still
do; grade level no longer does.

**Why:** Sept 5 review item 7 — students advance a grade every year and there
was no self-service path, forcing an admin ticket for a routine change. Real
name / email stay admin-only because they are the double-blind identity anchor.

**Implication for agents:** Treat `gradeLevel` + `section` as user-editable
profile fields. Only `firstName` / `lastName` / `email` require an admin route.

---

## Session pre/post-tests: scoped per session, not per class

**Decision:** The pre/post-test assessment (thesis module 4) is scoped to one
`SessionTest` per `ClassSession`, not per `TutorClass`. A class with 5
sessions can carry 5 independent tests, each gated to that specific
session's lifecycle (pre-test opens once published; post-test opens when the
tutor posts it on that session's test).

**Thesis text says otherwise (implicitly):** the thesis and the first
implementation attempt (an unmerged branch, `class-pre-post-tests`, commit
`1b6662c`) both modeled one PRE test + one POST test per class, covering the
whole class regardless of how many sessions it ran. That branch is now
superseded and safe to delete — its schema (`ClassTest`/`ClassTestQuestion`/
`ClassTestAttempt(+Item)`) and its migration
(`prisma/migrations/20260902081727_class_pre_post_tests/`) were never applied
to `main` and should not be resurrected.

**Why:** a single class-wide pre/post pair can't attribute a score change to
any particular session's material — with several sessions between the two
runs, "what caused the gain" is unrecoverable. Per-session scoping makes the
diagnostic meaningful: the pre-test measures readiness for *that* session's
topic, the post-test measures retention right after *that* session.

**Implication for agents:** don't look for `ClassTest*` models or
class-level test routes — they don't exist on `main`. The real models are
`SessionTest` / `SessionTestQuestion` / `SessionTestAttempt(+Item)`
(`prisma/schema.prisma`), one `SessionTest` per `sessionId` (unique). See
`docs/plans/assessments.md` for the full re-graining rationale.

## Session pre/post-tests: one question set served twice, not two separate tests

**Decision:** A `SessionTest` holds a single ordered `SessionTestQuestion[]`.
Learners take that *same* question set twice — once as a `PRE` attempt,
once as a `POST` attempt — via `SessionTestAttempt.kind`. There are no
separate PRE/POST question sets and no `kind` field on the test itself.

**Why:** `kind` living on the attempt (not the test) means `position` refers
to the identical question in both runs, which is what makes a per-question
pre→post delta ("did learners get Q3 right more often after the session?")
meaningful — comparing two independently-authored question sets wouldn't be.

**Implication for agents:**
- `pickQuestionIds()` (`src/lib/assessmentPicker.ts`, used by the tutor
  certification quiz) is **not** wired into session tests — a tutor builds a
  session test's question set manually (bank + self-authored questions), it
  is never auto-picked. Don't assume the two systems share a selection path.
- Every `AssessmentQuestion` query outside the certification-quiz/admin-bank
  path must filter `origin: "BANK"` (or intentionally not, with a comment) —
  see §5 of the plan. A tutor's self-authored (`origin: "TUTOR"`) questions
  must never leak into the certification quiz pool or another tutor's bank
  view.
- The full build (schema, backend, tutor/learner/admin UI, seed data) landed
  directly on `main` in one continuous effort (`Changes.md` Part 29, phases
  0–7) — there is no separate unmerged branch for this feature any more.

---

## Topic-requests-v2 rollout caused local dev-DB drift cleanup (2026-09-03)

**What happened:** while implementing `docs/plans/topic-requests-v2.md`, the
build agent found the shared local dev database (`katuwang_db`) had drift
from the `class-pre-post-tests` branch above — its `ClassTest*` tables and
two `assessment_questions` columns had been applied directly to the DB
outside a tracked migration on `main`. Reconciling schema drift via
`prisma migrate diff` against `main`'s `schema.prisma` **dropped those 4
stray tables and 2 stray columns** from the live local DB as a side effect.

**Why this is not data loss:** that branch's code and its own migration file
are untouched in git — checking it out and running `prisma migrate deploy`
+ reseeding fully restores the schema. Only ephemeral local dev/test data in
those tables was lost, not anything committed.

**Why this note exists:** the project owner said "acknowledge and move on"
when this was reported (2026-09-03), i.e. no action needed — but a DB
schema change of that shape (dropping tables outside the plan being
executed) should be confirmed with a human *before* it happens, not reported
after. If you find drift like this again, stop and ask rather than
resolving it unilaterally, even mid-task.

---

## 3 roles only — "Teacher Moderator" dropped

**Decision:** The platform ships with exactly 3 user roles —
`STUDENT_LEARNER`, `STUDENT_TUTOR`, `ADMIN`. There is no 4th "Teacher
Moderator" role or portal.

**Thesis text says otherwise:** The reference doc defines a "Teacher
Moderator" role (a TRIS faculty member who monitors sessions/assessment
analytics), lists it as one of four primary roles in Requirements Planning
(§3.2.1) and the ISO/IEC 25010 evaluation plan (§3.3), and its own internal
backlog table has a line item "Moderator Portal Baseline — Pending."

**Why:** Confirmed directly by the project owner (2026-09-03) — Teacher
Moderator was intentionally cut from scope. Moderation duties fold into
`ADMIN` instead of a separate role.

**Implication for agents:** Do not add a `TEACHER_MODERATOR` role, a
moderator portal, or route guards for it. Do not report "Teacher Moderator
not implemented" as a gap when comparing the app against the thesis doc —
it's dropped scope, not missed work. If asked to reconcile the two, this
file wins over the thesis doc.

---

## Known unbuilt modules — all resolved (2026-09-10 review)

There are no thesis modules left unbuilt. This section previously tracked two
pending items; both have shipped:

- **Chatbot Assistant** — built 2026-09-04 (see the dated section below).
- **Learner pre-test / post-test assessment** — built 2026-09-05, Changes.md
  Part 29. `SessionTest` / `SessionTestQuestion` / `SessionTestAttempt(+Item)`,
  one test per `ClassSession`, served twice via `SessionTestAttempt.kind`, with
  pre→post score-gain reporting. See the two "Session pre/post-tests" sections
  above for the design decisions. It is a distinct feature from tutor
  certification (`AssessmentAttempt` / `TopicCertification`, scoped to
  `TutorProfile`) — don't conflate the two when asked about "the assessment
  module."

`docs/reference/feature-checklist.md` now marks all six modules complete.

---

## Notification system — scoped out of the 2026-09-04 expansion

The notification expansion (Changes.md Part 18) deliberately did **not** build:

- **Session reminders** ("your class starts in 1h") — needs a scheduler /
  cron / queue. The app has no such infrastructure (no polling, no SSE, no
  background jobs) and no request-driven trigger point.
- **Assessment-unlocked** ("a topic you requested now has enough questions")
  — fires as a side effect of an admin adding bank questions over time, not
  from a single request. The narrower `QUESTION_REQUEST_RESOLVED` (admin
  explicitly resolves the tutor's request) covers the realistic case.
- **Declined-registration `REGISTRATION_REJECTED` notification** — still not
  written: a declined applicant now has status `DECLINED` (Changes.md Part 22,
  not `BANNED`) and still can't sign in to see an in-app row. The decline
  reason instead reaches them on the `/account-declined` screen, which is what
  the need actually was — so no notification is planned.

These are infrastructure gaps, not thesis divergences — no scope was cut
against the spec.

---

## Chatbot Assistant — built deterministic (no LLM), 2026-09-04

**Decision:** Module 5 shipped as a rule-based intent matcher — tokenise the
message, score it against a fixed catalogue of ~25 role-aware intents + a
15-entry FAQ knowledge base by keyword/synonym/regex overlap, and return a
predefined response (optionally with a deep link or, for the learner
recommendation intent, live class matches from `rankMatches`). See
`docs/reference/chatbot.md` and Changes.md Part 19.

**Thesis alignment:** this matches the thesis exactly — it describes
"intent-based response logic" and the delimitations say "no free-form
generative chat". There is no LLM, no external NLP service, and no new
runtime dependency.

**Implications for agents:**
- Don't add an LLM/generative layer to the chatbot — it's out of scope by
  the thesis delimitation, not a limitation to "fix".
- The FAQ set in `src/lib/chatbot/faq.ts` is a **starter** — the thesis wants
  it refined from TRIS stakeholder interviews. Grow it from the
  `chatbot_misses` table (unmatched queries logged there).
- The only new table is `ChatbotMiss`.
- The widget is gated by the `chatbotEnabled` platform setting (default ON).

**Update (2026-09-10):** a usability pass shipped the same day (Changes.md
Part 30) and later growth means the numbers above are historical. Current
state: **~35** role-aware intents, a **26-entry** FAQ knowledge base, typo
tolerance + a length-normalised confidence gate in `classifier.ts`, and an
**admin review page at `/admin/chatbot`** (`ChatbotMissesTable`, backed by
`GET /api/admin/chatbot-misses`) that groups misses by role + normalised
wording — the "grow from misses" loop is now closed in-app, no need to read
the table directly. See `docs/reference/chatbot.md` for the live architecture.

---

## Subjects & topics: compile-time enum → admin-editable tables (2026-09-04)

**Decision:** The subject taxonomy moved from the `SubjectArea` Prisma enum +
the static `SUBJECT_TOPICS` map to admin-editable `Subject` / `Topic` tables
(`/admin/subjects`). The `subject` column on the 6 models that had it
(`TutorClass`, `TopicRequest`, `TopicCertification`, `AssessmentQuestion`,
`AssessmentAttempt`, `QuestionRequest`) is now a plain `String` storing
`Subject.slug` — the slug is identical to the old enum value (`"MATH"`, …), so
the DB migration was a lossless `ENUM → VARCHAR` cast with no data-value
change and no backfill. Topics stay denormalised as strings on child rows;
`Topic` is the editable catalogue + validation source, and renaming a topic
fans the new name out to all 7 denormalised `topic` columns in one
transaction.

**Path chosen:** "string column + catalogue tables" (plan Path B), not a full
foreign-key rewrite (Path A). B delivers the same admin capability with a far
smaller blast radius and no FK migration; the app never had DB-level
referential integrity on `subject` anyway. See
`docs/plans/subject-topic-management.md`.

**Implications for agents:**
- There is no `SubjectArea` enum any more. `subject` is a `string` slug
  everywhere. Validate it with `subjectExists()` / `topicExists()` from
  `src/lib/subjects.ts` (cached; falls back to the static `SUBJECT_TOPICS`
  when the DB is unreachable, e.g. in unit tests).
- `src/lib/subjectTopics.ts` still exists — `normalizeTopic()` is the canonical
  topic-string normaliser, and `SUBJECT_TOPICS` is the seed/fallback list. It
  is **not** the source of truth at runtime; the `subjects`/`topics` tables are.
- Client dropdowns use the `useSubjectCatalog()` hook. A few non-critical spots
  still read the static map (`chatbot/recommend`, `api/dev`, the coverage
  report, `QuestionBankManager`'s drill-down) — fine to leave, convert
  opportunistically.
- Deleting a subject/topic that's in use is blocked (409); deactivate
  (`active:false`) instead. `Subject.slug` is immutable once created.

## How to add a new entry here

When a decision is made that contradicts or supersedes something in the
thesis reference doc, add a new `##` section above (newest first) with:
**Decision**, **Thesis text says otherwise** (quote or paraphrase + location
if relevant), **Why** (who decided, when, and the reason given), and
**Implication for agents** (the concrete "don't do X" or "do Y instead").

## Certification decisions require qualification evidence

Standard administrator approval requires a submitted passing assessment for the exact tutor/subject/topic, using that attempt's saved threshold. Manual certification is a separate, explicitly selected alternative requiring a reason and topic-specific evidence, persisted with a distinct audit action. It does not fabricate an assessment pass. Automatic quiz certification records its source attempt. Legacy records retain their unknown provenance instead of inventing evidence. All certification writers serialize on the tutor profile. This is the user-approved policy for real-student use (2026-11-07).

## Real certification uses a reviewed bank

Demo and unreviewed questions may support practice/diagnostic teaching tests but cannot count toward qualification readiness or grant a real tutor credential. Each approved question version needs a recorded topic competency, qualified reviewer credentials, evidence and attestation; approval freezes its content. Corrections require independent review; revocation or retirement prevents affected attempts from granting new credentials. Existing attempts default to practice eligibility and cannot be retroactively promoted by reviewing their questions. Standard admin approval checks the attempt and current bank review; the audited manual evidence alternative remains available. Seed scripts append DEMO questions, deduplicate and retain existing attempts/test links and assessment settings. Legacy credential records keep their known/unknown provenance; this gate does not fabricate past reviews. No qualified review is claimed for generic seed content.

## Session bank follows the admin certification requirement (2026-11-16)

The `requireCertificationForClassCreation` setting also governs tutor access to
shared bank material for session tests. When disabled, an owner can build and
reopen class tests with active bank questions in the class subject without a
certification. When enabled, exact certified subject/topic checks apply to
browsing, saving and reopening linked tests. This aligns the bank with the
owner-authorized class-creation mode; it does not grant certifications or change
the separate approved-content/evidence requirements for qualification quizzes.

## No chat widget in the admin portal (2026-11-28)

**What:** The floating chatbot widget is shown only in the learner and tutor portals. `src/app/admin/layout.tsx`
no longer passes `chatbotEnabled`, and the admin Help page no longer mentions the chat helper. The admin
**Chatbot** page (unanswered-question review) and the `chatbotEnabled` setting stay.

**Why:** The project owner asked to remove it from the admin portal (2026-11-28). Admins have the Help page and
the full sidebar; the assistant is aimed at students.

**Implication for agents:** Don't re-add `ChatWidget` to the admin layout. The ADMIN-role intents in
`src/lib/chatbot/intents.ts` are now unreachable from the UI; leave them unless asked to clean them up.

## Suspended or banned tutors' classes are hidden from learners (2026-11-30)

**What:** A class is only browsable, matchable (Auto Match and the chatbot) and enrollable while its tutor's
account is ACTIVE. `ACTIVE_TUTOR_WHERE` in `src/lib/classQueries.ts` filters browse and matching; the enroll
route returns 403 "This class is not available for enrollment." Learners already enrolled still see the class
under My Classes. Nothing is changed on the class itself, so reinstating the tutor brings it back.

**Why:** Suspending a user only changed the user row, so their scheduled classes stayed open to new learners
(found in the 2026-11-30 Auto Match review). The thesis doesn't cover this case.

**Implication for agents:** Don't add a tutor-*grade* filter to these queries (learner discovery is any-grade);
the `tutorProfile` key in the browse `where` is the account-status filter only, and tests assert exactly that.

