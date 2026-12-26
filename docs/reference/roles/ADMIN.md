# ADMIN Role

The `ADMIN` role manages the Katuwang platform: moderating accounts and classes, reviewing tutor certifications, configuring platform-wide settings, and viewing reports. Admins access the `/admin` portal. Admin accounts cannot be moderated by other admins (self/peer protection is enforced at the API level).

The `Role` enum has two admin tiers. Both use this portal, and `isAdminRole()` in `src/lib/permissions.ts` accepts either:

- **`ADMIN`**: everything on this page, except the items marked *super admin only*.
- **`SUPER_ADMIN`**: an `ADMIN` with extra powers. A super admin can:
  - manage admin accounts (`/admin/admins`);
  - read the audit log;
  - run the certification catalog migration.

  It is not a fourth user role in the thesis sense ([ADR 0001](../../decisions/0001-3-roles-only-teacher-moderator-dropped.md)). Create the first super admin with `pnpm seed:super-admin` ([seeding guide](../../guides/seeding.md)).

Source: `src/app/admin/**`, `src/app/api/admin/**`, `src/components/admin/**`

---

## User Management (`/admin/users`)

- **List & search learner/tutor accounts** — paginated list of all `STUDENT_LEARNER` and `STUDENT_TUTOR` users (admins are excluded from the list). Filterable by role, account status, and free-text search across first name, last name, email, and anonymous ID.
  (`GET /api/admin/users`)
- **Suspend a user** — set a user's account status to `SUSPENDED`, with a required reason and an optional duration in days. If a duration is given, the suspension auto-expires (`statusExpiresAt`); if omitted, the suspension is indefinite until an admin lifts it.
  (`PATCH /api/admin/users/[userId]`)
- **Ban a user** — set a user's account status to `BANNED` (indefinite, with a reason).
- **Reactivate a user** — restore a suspended/banned account back to `ACTIVE`.
- **Registration approval** (`/admin/registrations`, active while `requireRegistrationApproval` is on) — approve → `ACTIVE`; decline → `DECLINED` (distinct from `BANNED`, which is a policy action on an already-active account). A declined applicant can't sign in; when they try, they're sent to `/account-declined`, which shows the decline reason. The Users table hides `DECLINED` accounts unless you filter for that status.
  (`GET /api/admin/registrations`, `PATCH /api/admin/registrations/[userId]`)
- **Email verification** (toggle `requireEmailVerification` in Platform Settings, added 2026-09-14). When on, an account without a verified email can't log in until it enters the six-digit code emailed to it (`User.emailVerifiedAt`, `VerificationToken` model). This is checked *before* `requireRegistrationApproval`. The setting defaults to off, because turning it on blocks every existing account that has no verified email. To require verification only for new sign-ups, set the env var `REQUIRE_SIGNUP_EMAIL_VERIFICATION=true`; existing accounts keep access.
- Every status change is written to the audit log automatically.
- **Profile picture moderation** (on a learner's or tutor's page). The four actions:
  - **Warn**: sends the user a notification.
  - **Remove**: deletes the stored image.
  - **Lock**: blocks the user from uploading or removing a picture (`profilePictureLocked`).
  - **Unlock**: lifts the lock.

  Each action takes an optional reason, notifies the user and is audit-logged (`PROFILE_PICTURE_WARNING`/`_REMOVED`/`_LOCKED`/`_UNLOCKED`). Admin accounts can't be targeted (400).
  (`POST /api/admin/users/[userId]/avatar-action`, body `{ action: "WARN"|"REMOVE"|"LOCK"|"UNLOCK", reason? }`)

## Admin Accounts (`/admin/admins`) — super admin only

- **List admins and super admins**, with search, a role and status filter, sorting and pagination (`GET /api/admin/admins`). Open one with `GET /api/admin/admins/[adminId]`.
- **Create an admin account** (`POST /api/admin/admins`). The form takes first and last name, email and optional contact info.
  - The new account is always created as `ADMIN`: the server forces the role, so it can't be raised to super admin.
  - The account is active and email-verified, and gets the next `ADM-####` ID.
  - The email must pass the sign-up domain allowlist. A duplicate email or recovery email returns 409.
  - An invitation email sends a set-password link (`/reset-password?token=…`) that is valid for 48 hours.
  - The creation is audit-logged.
- **Suspend, ban or reactivate an admin** (`PATCH /api/admin/admins/[adminId]`, body `{ status: "ACTIVE"|"SUSPENDED"|"BANNED" }`). You can't change your own status (400) or any super admin's (403).
- The page and its API routes refuse non-super admins: `/unauthorized` for the page (in `src/proxy.ts` and the page itself), 401/403 for the API.
- Admin accounts cannot be modified through this endpoint (`400 Cannot modify an admin account`).

## Class Moderation (`/admin/classes`)

- **List & search all tutor classes** platform-wide — paginated, filterable by subject and status, free-text search across class code, topic, tutor first/last name, and tutor anonymous ID. Each row shows the class code above the subject.
  (`GET /api/admin/classes`)
- **Suspend a class** — only a `SCHEDULED` class can be suspended; requires a reason and optional duration (auto-reinstates when the duration elapses, see `reinstateExpiredClasses`).
- **Ban a class** — a `SCHEDULED` or `SUSPENDED` class can be banned (indefinite, with a reason); the owning tutor can no longer modify it.
- **Reinstate a class** — a `SUSPENDED` or `BANNED` class can be returned to `SCHEDULED`.
- **Recommend a class to a learner** (added 2026-09-14) — from a class's detail page (`/admin/classes/[id]`), search for a learner by anonymous ID/name and recommend that class to them, with an optional internal note. Purely informational: creates a `ClassRecommendation` row and sends the learner a `CLASS_RECOMMENDED_BY_ADMIN` notification linking to the class; the learner still has to self-enroll, there's no auto-enrollment. A class can only be recommended once to the same learner (`409` on repeat). Unrelated to the chatbot's own learner-initiated class recommendation (see `docs/decisions/README.md`).
  (`GET`/`POST /api/admin/classes/[classId]/recommendations`)

## Class Appeals (`/admin/class-appeals`)

- Tutors can contest a suspension/ban on one of their classes. The queue has Pending / Approved / Rejected tabs; each row shows the class, the moderation reason, and the tutor's appeal text.
- **Approve** → the appeal is `APPROVED`, the class is reinstated to `SCHEDULED` (moderation reason/expiry cleared), an audit row is written, and the tutor gets a `CLASS_APPEAL_APPROVED` notification.
- **Reject** (with an optional note) → the appeal is `REJECTED`, the moderation stands, and the tutor gets `CLASS_APPEAL_REJECTED`. The tutor may appeal again.
  (`GET /api/admin/class-appeals`, `PATCH /api/admin/class-appeals/[appealId]`)
  (`PATCH /api/admin/classes/[classId]`)
- All class moderation actions are recorded in the audit log.
- **Banning** a class re-opens any topic request still linked to it (`status in ACCEPTED, ENROLLED` → `OPEN`, `fulfilledClassId` nulled, learner notified) in the same transaction.

## Abuse Reports (`/admin/abuse-reports`)

- Learners report a **tutor** or a **class** from a checklist of common violations plus an optional "Other" free-text message (a learner can only report a tutor whose class they joined, or a class they're enrolled in). The queue has Pending / Resolved / Dismissed tabs plus a **target filter** (All / Tutor reports / Class reports); each row shows the target (tutor `TUT-XXXX` or a link to the class), the reporter as `STU-XXXX` only (never a real name), the ticked reasons, and any free-text detail.
- Tutors report a **learner** who has joined one of their classes (since 2026-11-26). These appear in the same queue as "Learner" reports, filed by a `TUT-` ID; filter with "Learner reports" (`?targetType=LEARNER`). Each row carries `learner { id, anonymousId }` and the reporter's `role`.
- **Resolve** (confirm dialog, optional note) → the report is `RESOLVED`, an audit row is written (`REPORT_RESOLVED`, target `REPORT`), and the reporter gets a `REPORT_REVIEWED` notification. Use this once you've acted on it.
- **Dismiss** (optional note) → the report is `DISMISSED`, audit `REPORT_DISMISSED`, reporter gets `REPORT_REVIEWED`.
- This screen does **not** suspend or ban anyone — apply enforcement from the Users or Classes pages. A report can only be reviewed once.
  (`GET /api/admin/abuse-reports`, `PATCH /api/admin/abuse-reports/[reportId]`)

## Topic Request Moderation (`/admin/topic-requests`)

- **List & search all topic requests** platform-wide — paginated, filterable by status, subject, and `scope` (`public` vs `directed`), free-text search across the learner's name/anonymous ID and topic text. Each row shows the learner (anonymized + real name, admin accountability view), the directed-to tutor (if any), and the linked class summary (if any).
  (`GET /api/admin/topic-requests`)
- **Close a request** — set a non-terminal request to `CANCELLED` with an optional reason; nulls `fulfilledClassId` (the class, if any, is left alone — only the link is cleared). Learner is notified.
- **Re-open a request** — set a `CANCELLED` or `ACCEPTED` request back to `OPEN`; nulls `fulfilledClassId`. Learner is notified.
  (`PATCH /api/admin/topic-requests/[id]`)
- All actions are recorded in the audit log (`TOPIC_REQUEST_STATUS_CHANGE` / `TOPIC_REQUEST`).
- A `TutorClass` an admin **bans** also re-opens any topic request still linked to it (`→ OPEN`, unlinked, learner notified) — see Class Moderation below.

## Tutor Certification Review (`/admin/assessment/certifications`)

- Lives in the **Assessment** nav group alongside Question Bank / Requests / Results / Session Tests — it's the human sign-off on a passed assessment. `/admin/certifications` (old path) permanently redirects here.
- When `autoCertifyOnAssessmentPass` is **off** (default), a tutor who passes an assessment gets a `PENDING` `TopicCertification` that shows up on the Pending tab for an admin to approve; when it's **on**, passing goes straight to `CERTIFIED` and the Pending tab stays empty (Certified/Rejected tabs remain the certification ledger).
- **Review topic certification requests** — Pending / Certified / Rejected tabs, with topic + tutor-ID search, subject filter, sort, and pagination. Each row shows the requesting tutor's anonymized + real identity (admin-only view retains real names for accountability).
  (`GET /api/admin/certifications?status=&q=&subject=&sort=&page=&pageSize=`)
- **Approve a certification request** — marks the request `CERTIFIED`, stamps `certifiedAt` + `reviewedAt`. Certified tutors are trusted to teach that specific topic (used to gate class creation when `requireCertificationForClassCreation` is enabled).
- **Reject a certification request** — marks the request `REJECTED`, stamps `reviewedAt`, and stores an optional `reviewNote` (feedback shown to the tutor). The row is kept (not deleted); the tutor can re-request, which reopens it as `PENDING`.
  (`PATCH /api/admin/certifications/[certificationId]`)
- Certification decisions are recorded in the audit log (the rejection note is copied to the log `reason`).

## Question Bank (`/admin/assessment/question-bank`)

- Lives in the **Assessment** nav group. `/admin/question-bank` (old path) permanently redirects here.
- **Author bank questions** — drill in by subject → topic, then add single-answer multiple-choice questions (prompt, optional explanation, 2–6 options with exactly one marked correct). Every admin-authored question is created with `origin: "BANK"`; a tutor's self-authored session-test questions (`origin: "TUTOR"`) never appear here.
  (`GET`/`POST /api/admin/assessment-questions?subject=&topic=&active=&q=&page=&pageSize=`)
- **Edit or retire a question** — full content edits (prompt/explanation/options) are only allowed before the question has been used in any certification attempt or session test; once `inUse`, only the `active` flag can be toggled (retiring it hides it from future picks without touching history). **Delete** is hard and only works on an unused question — an in-use one must be retired instead.
  (`PATCH`/`DELETE /api/admin/assessment-questions/[questionId]`)
- **Coverage view** — one row per curated (subject, topic) showing the active question count, the effective global config, a `ready` flag (`activeCount >= minBankSize`), and how many open question requests exist for that topic.
  (`GET /api/admin/assessment-questions/coverage`)
- All question CRUD is recorded in the audit log (`QUESTION_CREATED`/`QUESTION_UPDATED`/`QUESTION_RETIRED`/`QUESTION_DELETED`).
- **Qualification review.** A question counts toward real tutor certification only when it is `APPROVED`. To approve one, record:
  - the topic competency it tests;
  - the reviewer's qualifications;
  - the review evidence;
  - an attestation.

  Approval locks the question's content. Approving a `DEMO` question is refused. **Revoke** puts an approved question back to `UNREVIEWED`. See [ADR 0017](../../decisions/0017-real-certification-uses-a-reviewed-bank.md).
  (`POST /api/admin/assessment-questions/[questionId]/review`, body `{ decision: "APPROVE", competency, reviewerCredentials, evidence, … }` or `{ decision: "REVOKE", reason }`)
- **Correct a question** by creating a new version instead of editing a locked one.
  - The new version starts `UNREVIEWED` and the old one is retired.
  - It needs a reason of at least 10 characters, and only the latest version can be corrected.
  - It is audit-logged as `QUESTION_VERSION_CREATED`.
  (`POST /api/admin/assessment-questions/[questionId]/versions`)
- **Administrative bank approval**: one confirmed action that marks every active, latest, non-`DEMO` bank question `APPROVED`, with `qualificationApprovalMethod: "ADMIN_APPROVAL"` and the question locked.
  - Each question gets an audit entry (`QUESTION_ASSESSMENT_ADMIN_APPROVED`) recording a content hash and `academicReviewAttested: false`.
  - It takes a reason of at least 20 characters and has a dry run, and nothing is saved if any part fails.
  (`POST /api/admin/assessment-questions/approve-bank`, body `{ reason, administrativeApproval: true, dryRun? }`)

## Question Requests (`/admin/assessment/requests`)

- Lives in the **Assessment** nav group — the review queue for a tutor's "please add more questions for this topic" request (`POST /api/tutor/question-requests`).
- **List** — Open (default) / Resolved / Dismissed, filterable by subject and a topic/tutor-anonymous-ID search.
  (`GET /api/admin/question-requests?status=&subject=&q=&page=&pageSize=`)
- **Resolve** (after adding bank questions) or **Dismiss** (with an optional note) — either way the request leaves the Open tab; the tutor gets a `QUESTION_REQUEST_RESOLVED` or `QUESTION_REQUEST_DISMISSED` notification linking to `/tutor/assessments`.
  (`PATCH /api/admin/question-requests/[requestId]`) — only an `OPEN` request can be resolved (`400` otherwise).
- Recorded in the audit log as `QUESTION_REQUEST_RESOLVED` regardless of which decision was made.

## Assessment Results (`/admin/assessment/results`)

- Lives in the **Assessment** nav group — read-only visibility into every tutor **certification** `AssessmentAttempt` (not to be confused with the per-session `SessionTest` results below).
- **List** — filterable by subject, topic, status (`IN_PROGRESS`/`PASSED`/`FAILED`), and a tutor-anonymous-ID search.
  (`GET /api/admin/assessment-attempts?subject=&topic=&status=&q=&page=&pageSize=`)
- **View one attempt** — full per-question breakdown with the correct answer revealed (admin-only; the tutor's own results view doesn't reveal unanswered correct options the same way).
  (`GET /api/admin/assessment-attempts/[attemptId]`)
- No write routes — admins observe attempts, they don't create or grade them.

## Platform Settings (`/admin/settings`)

Admin-configurable boolean flags stored in `PlatformSetting`, grouped on the page as **General** and **Assessment**:

General:
- **`registrationOpen`** — toggles whether new learner/tutor registrations are accepted (`POST /api/register` checks this and returns `403` when closed). Defaults to `true`.
- **`requireCertificationForClassCreation`** — when enabled, tutors may only create a class covering topics they hold a `CERTIFIED` `TopicCertification` for. Defaults to `false`.
- **`matchingEnabled`** — when disabled, the learner "Find a Class" matcher (`POST /api/learner/match`), topic requests (`/api/learner/topic-requests`), and the tutor request queue (`/api/tutor/topic-requests`) all return `403`. Defaults to `true`.
- **`showTutorRealNames`** — override for the double-blind default; when enabled, learners see a tutor's real name instead of just their `TUT-XXXX` anonymous ID. Defaults to `false`.
- **`requireRegistrationApproval`** — gates whether new accounts land `PENDING` (needing the `/admin/registrations` approve/decline step above) or go straight to `ACTIVE`. Defaults to `false`.
- **`requireEmailVerification`** (added 2026-09-14) — see User Management above. Defaults to `false`.

Assessment:
- **`autoCertifyOnAssessmentPass`** — when off (default), a tutor who passes an assessment gets a `PENDING` `TopicCertification` for an admin to approve on the Tutor certifications screen; when on, passing goes straight to `CERTIFIED`. Defaults to `false`.
- **`chatbotEnabled`** — see Chatbot assistant below. Defaults to `true`.
- **`sessionTestsEnabled`** — when disabled, a tutor cannot create or publish a session test and a learner cannot start a pre/post attempt; already-collected results stay fully readable regardless. Defaults to `true`.

(`GET`/`PATCH /api/admin/settings`)

**Global assessment config** — three numeric platform-wide values applied to every subject/topic (not per-`(subject, topic)`), edited on the same page under the Assessment group:
- **Questions per attempt** (`questionCount`, 1–50, default `5`) — how many questions each assessment attempt serves.
- **Pass mark %** (`passPercent`, 1–100, default `80`) — % correct required to pass.
- **Minimum bank size** (`minBankSize`, 1–200, default `5`) — active questions a topic needs before it's assessable.

(`GET`/`PATCH /api/admin/assessment-configs`, upserts `PlatformSetting` rows, logs `ASSESSMENT_CONFIG_UPDATED`)

This page also has a **My Account** section (added 2026-09-14) to change your own password — the
first self-service account surface admins have had, since this page previously covered only
platform-wide settings. (`POST /api/admin/profile/password`, `401` on a wrong current password.)

- **Assessment time limit** (2026-11-26; always on since 2026-12-08) — "Time limit (minutes)" in the Assessment settings: minutes a tutor has per certification-quiz attempt, 1–180, default 15. It can no longer be switched off; a stored `0` reads as the default (`assessmentTimeLimitMinutes`, `PATCH /api/admin/assessment-configs`).
- **Allowed email domains** (2026-11-26) — a comma-separated list such as `school.edu.ph, deped.gov.ph`. When it has entries, `POST /api/register` and admin invitations reject any other domain and name the approved ones; empty accepts every domain. Existing accounts are not affected. Stored as the `allowedEmailDomains` platform setting (`PATCH /api/admin/settings` with `{ key: "allowedEmailDomains", value: "…" }`).

## Top-bar search (`/admin/search`)

- One box in the top bar with a **Tutor / Student / Class** picker (since 2026-11-28; it used to offer Everything, Tutor code, Subject, Topic, Class code). Tutor and Student match that role's accounts by name, email or anonymous ID and open the user's page; Class matches class code, subject or topic and opens Classes filtered to that code. An empty Tutor result offers "Search students instead" and vice versa.
  (`GET /api/search?q=&scope=tutor|student|class`)

## Dashboard & Analytics (`/admin`)

One page (since 2026-11-26; `/admin/reports` redirects here):

- **Stat cards** — learners, tutors, scheduled classes, and items waiting for a decision.
- **Needs attention** — one row per review queue, linking to it.
- **Analytics**, aggregated via Prisma `groupBy` and charted in `ReportsView.tsx`:
  - Enrollment cards (records, current, withdrawn, new in the period) and an enrollment trend.
  - Users by role, by grade level, and by account status; classes by subject and by status; certifications by status.
  - **Filters, per chart** (since 2026-11-28): each chart has its own filter row and Clear button, offering only the filters that apply to it — never the field it groups by. Enrollments (cards + trend): period, grade level, subject. Users by role: period, grade. Users by grade level: period, role. Users by status: period, role, grade. Classes by subject: period, grade. Classes by status and certifications by status: period, grade, subject. Period is all time, last 7 / 30 / 90 days, last 12 months, or a custom range of up to 366 days; with a period a chart counts records created inside it, and the enrollment trend is per day up to 92 days and per month beyond. With no period the enrollment trend covers the last 30 days.

**Generate a report** (card on the same page, added 2026-11-19): pick a report — platform overview, users registered, classes created, enrollments, session tests (pre/post), topic certifications or (super admin only) audit log — and a date range (PHT, default last 90 days, max 366), then download PDF or CSV. Exports include real names/emails; capped at 5,000 rows with a note when truncated.
(`GET /api/admin/report?format=pdf|csv&scope=…&from=YYYY-MM-DD&to=YYYY-MM-DD`)

(`GET /api/admin/reports?chart=<id>&from=&to=&role=&gradeLevel=&subject=` — one chart per request; filters the chart does not take are ignored)

## Audit Log (`/admin/audit-log`) — super admin only

- **View moderation action history** — paginated `AuditLog` entries, each showing which admin performed the action, the action type, target type/ID, optional reason, and timestamp. Covers every write action across the portal.
- Since 2026-11-26 only `SUPER_ADMIN` can read it: the page and nav entry, `GET /api/admin/audit-log` (`403` for a standard admin), the `audit-log` export scope, the "View audit log" links, and "Recent moderation history" on a user's page. Standard admins' actions are still recorded.
  (`GET /api/admin/audit-log`)

## Contact Messages (`/admin/contact-messages`)

- Messages from the public `/contact` form, which needs no sign-in (people who are suspended, banned, declined, pending or locked out). Each shows the sender's name, reply email, category, time and message.
- **Open** tab: oldest first, with the count on the sidebar entry. Reply by email (the address is a `mailto:` link), then **Mark as handled**. **Handled** tab: most recent first, with who handled it; **Reopen** returns a message to Open.
- Every change is audited (`CONTACT_MESSAGE_HANDLED` / `CONTACT_MESSAGE_REOPENED`) with the category only. New messages raise a `CONTACT_MESSAGE_NEW` notification for every active admin.
  (`GET /api/admin/contact-messages?status=OPEN|HANDLED&page=`, `PATCH /api/admin/contact-messages/[messageId]` with `{ "status": "HANDLED" | "OPEN" }`; public `POST /api/contact` with `{ name, email, category, message }`, 5 per hour per IP)

## Grade Changes (`/admin/grade-changes`)

- Learners and tutors can't edit their grade level; they ask here ([ADR 0029](../../decisions/0029-grade-level-changes-need-admin-approval.md)). Each request shows the student's real name, anonymous ID, role, current → requested grade, section and reason.
- **Pending** tab: oldest first, with the count on the sidebar entry. **Approve** sets the student's grade; **Reject** takes an optional note that is sent to the student. **Approved / Rejected / Cancelled** tabs show the history, with who decided and when.
- Each decision is audited (`GRADE_CHANGE_APPROVED` / `GRADE_CHANGE_REJECTED`, target `GRADE_CHANGE_REQUEST`) and notifies the student. A new request raises `GRADE_CHANGE_REQUEST_NEW` for every active admin and super admin.
- Existing enrollments are not touched when a grade changes.
  (`GET /api/admin/grade-changes?status=PENDING|APPROVED|REJECTED|CANCELLED&page=&id=`, `PATCH /api/admin/grade-changes/[requestId]` with `{ "decision": "APPROVE" | "REJECT", "note"?: "≤500 chars" }`; `409` if it is no longer pending)

## Notifications (`/admin/notifications`)

- A **Notifications** sidebar item (bell icon, under "Review") shows an unread-count badge, and the topbar bell shows a red dot when you have unread notifications — clicking it opens a dropdown of the 8 most recent. Both refresh on navigation.
- The page (and the dropdown) list notifications newest first. Clicking a row marks **just that one** read and follows its link if it has one; a "Mark all read" button clears the rest.
- The moderation actions an admin performs (approve registration, review certification, resolve a question request, ban a class) send notifications to the **affected tutor or learner**, not to admins.
- Admin-directed notifications go to every active admin **and super admin**: `QUESTION_REQUEST_NEW`, `REPORT_NEW`, `CLASS_APPEAL_NEW`, `CONTACT_MESSAGE_NEW` and `GRADE_CHANGE_REQUEST_NEW`.
- **Links open the item, not just the list** (2026-12-08). Each of those links carries `?id=<item>`, and the list page then shows only that item, under a "Showing the item from your notification · Show all" banner. If another admin already handled it, the banner says so; switching tabs keeps the focus so the item can still be found. The list APIs (`/api/admin/abuse-reports`, `class-appeals`, `contact-messages`, `question-requests`, `grade-changes`) accept the same `id` filter.
  (`GET /api/notifications`, `POST /api/notifications/read` — not admin-gated)

## Chatbot assistant

- **No chat widget in the admin portal** (since 2026-11-28 — see `docs/decisions/README.md`). The floating help widget appears only for learners and tutors; admins use Help & FAQs. The **Chatbot** page still reviews what learners and tutors asked that it could not answer.
- **Toggle:** *Settings → Chatbot assistant* (`chatbotEnabled`, default ON). When off, the widget is hidden everywhere and `POST /api/chatbot` returns `403`.
- **Unmatched queries** are logged to the `chatbot_misses` table (`message`, `role`, `userId`, `createdAt`).
  (`POST /api/chatbot` — not admin-gated)

## Chatbot misses (`/admin/chatbot`)

- **Review unanswered questions** — every logged `ChatbotMiss` grouped by role + normalised wording (case/punctuation-insensitive), showing the most recent phrasing, a count, and first/last-seen timestamps. Sortable by count / first seen / last seen; filterable by role and a text search. Read-only — use it to grow `src/lib/chatbot/faq.ts` / `intents.ts` with real, recurring questions.
  (`GET /api/admin/chatbot-misses`)

## Session Tests (`/admin/session-tests`)

Read-only visibility into every tutor-built session pre/post-test, double-blind
throughout (never a learner's real name/id, only `anonymousId`):

- **List** — every `SessionTest` across the platform, paginated, filterable by
  subject, status (`DRAFT`/`PUBLISHED`/`CLOSED`), and a text search across
  title/class code/tutor anonymous id. Each row shows the class, tutor,
  session topic, status, and question/attempt counts.
  (`GET /api/admin/session-tests`)
- **View results** — the same per-question and per-learner pre/post/delta
  breakdown the tutor sees, plus per-attempt drill-down.
  (`GET /api/admin/session-tests/[testId]/results`, `.../attempts/[attemptId]`)
- Cannot create, edit, publish, or close a test — building is tutor-only;
  this page is oversight, not authoring.

## Completion Certificates (`/admin/completion-certificates`)

- List every issued completion certificate. Filter by learner name, certificate number or class code, by subject or class, and by issue-date range (in Philippine time). Results are paginated. Admins also see the email delivery status, the number of attempts and the last error.
  (`GET /api/certificates`; a learner calling the same route gets only their own certificates)
- **Retry delivery** of a certificate whose email `FAILED`. This queues it again for the certificate worker; for any other status it returns 409.
  (`POST /api/admin/completion-certificates/[certificateId]/retry` → 202)
- Download a PDF with `GET /api/certificates/[certificateId]/download`. It returns 409 while the PDF is still being prepared.
- How certificates are issued and delivered: [certificates.md](../../explanation/certificates.md).

## Certification catalog migration — super admin only

`POST /api/admin/certifications/migrate-catalog` moves existing topic certifications onto the current subject/topic catalog. It requires:

- a `SUPER_ADMIN` session;
- a request from the site's own origin;
- an `operationId`;
- a reason of at least 20 characters.

It runs as a dry run by default. To apply it, send `confirmReplacement: true` with the `expectedFingerprint` that the dry run returned. Background: [CERTIFICATION_CATALOG_MIGRATION.md](../curriculum/CERTIFICATION_CATALOG_MIGRATION.md).

## Subjects & Topics (`/admin/subjects`)

- The subject/topic taxonomy is admin-editable (was a compile-time enum + static list). Subjects have a display `name` and an immutable `slug` (what every `subject` column stores); topics belong to a subject.
- **Add / rename / reorder / activate-deactivate** subjects and topics. **Renaming a topic** rewrites the stored topic string on every class, session, request, certification, question, and attempt that used it (one transaction).
- **Deleting** a subject is blocked (`409`) while any class / request / question / certification / attempt references its slug — deactivate it instead. **Deleting a topic** that's in use soft-deletes it (`active: false`, hidden from new dropdowns); an unused topic is removed outright. `slug` cannot be changed.
  (`GET/POST /api/admin/subjects`, `PATCH/DELETE /api/admin/subjects/[id]`, `POST /api/admin/subjects/[id]/topics`, `PATCH/DELETE /api/admin/topics/[id]`, `GET /api/subjects` — read-only, any authed role)

## API Reference

All endpoints below require an authenticated session with `role === "ADMIN"`, or respond `401 { error: "Unauthorized." }`.

### `GET /api/search`
Quick search behind the top-bar box and the search results page (`/learner/search`, `/admin/search`). **Not** admin-gated (any authenticated role), but results are role-scoped: an admin sees all classes, all non-admin accounts, and topic matches.

**Query params**: `q` (required; fewer than 2 characters returns `{ groups: [] }`).

**200** → `{ groups: [{ kind: "class" | "tutor" | "topic", label, items: [{ id, title, subtitle?, href }] }] }`. 6 items per group by default, or `limit` (1–30) when the search results page asks for more; account rows link to `/admin/users/[id]`, class rows to a pre-filtered `/admin/classes`.
**401** → not authenticated.
**500** → `{ error }`.

### `GET /api/admin/users`
List/search learner + tutor accounts (admins excluded).

**Query params** (all optional): `q` (free-text: first/last name, email, anonymous ID), `role` (`STUDENT_LEARNER` \| `STUDENT_TUTOR`), `status` (`ACTIVE` \| `SUSPENDED` \| `BANNED` \| `PENDING` \| `DECLINED` — omitted excludes `DECLINED`), `gradeLevel`, `sort` (`createdAt` default \| `name` \| `status` \| `role` \| `code`) + `dir`, `page` (default `1`), `pageSize` (default `10`, max `100`).

**200** → `{ users: User[], total, page, pageSize }` — each `User` includes `id, anonymousId, firstName, lastName, email, role, gradeLevel, section, status, statusReason, statusUpdatedAt, statusExpiresAt, createdAt`.

**500** → `{ error }`.

### `PATCH /api/admin/users/[userId]`
Suspend, ban, or reactivate a learner/tutor account.

**Body**
```json
{ "status": "ACTIVE" | "SUSPENDED" | "BANNED", "reason": "string (≤500 chars, optional)", "durationDays": "int 1–365 (optional; SUSPENDED only)" }
```
- `durationDays` set → `statusExpiresAt` computed via `computeExpiresAt`; omitted → indefinite (`null`).
- Writes an `AuditLog` entry (`USER_STATUS_CHANGE`) in the same transaction.

**200** → updated `{ id, anonymousId, status, statusReason, statusUpdatedAt, statusExpiresAt }`.
**400** → target is an admin account (`"Cannot modify an admin account."`) or body fails Zod validation.
**404** → user not found.
**500** → `{ error }`.

### `GET /api/admin/classes`
List/search all tutor classes platform-wide.

**Query params** (all optional): `q` (topic, tutor first/last name, tutor anonymous ID), `subject` (subject slug string), `status` (`ClassStatus` enum), `page`, `pageSize` (same defaults as users).

**200** → `{ classes: TutorClass[], total, page, pageSize }` — each class includes `topics: string[]`, `tutor: { id, anonymousId, firstName, lastName }`, and enrollment count.
**500** → `{ error }`.

### `PATCH /api/admin/classes/[classId]`
Suspend, ban, or reinstate a class.

**Body**
```json
{ "status": "SCHEDULED" | "SUSPENDED" | "BANNED", "reason": "string (≤500 chars, optional)", "durationDays": "int 1–365 (optional; SUSPENDED only)" }
```
- `SUSPENDED` allowed only from `SCHEDULED`.
- `BANNED` allowed only from `SCHEDULED` or `SUSPENDED`.
- `SCHEDULED` (reinstate) allowed only from `SUSPENDED` or `BANNED`.
- `durationDays` set on suspend → `suspendedUntil` computed; class auto-reinstates via `reinstateExpiredClasses` once elapsed.
- Writes an `AuditLog` entry (`CLASS_STATUS_CHANGE`).

**200** → updated `TutorClass`.
**400** → invalid state transition or failed validation.
**404** → class not found.
**500** → `{ error }`.

### `GET`/`POST /api/admin/classes/[classId]/recommendations`
List, or create, a `ClassRecommendation` directing this class at a specific learner. Added 2026-09-14.

**POST body**
```json
{ "learnerId": "string (a STUDENT_LEARNER user id)", "note": "string (≤500 chars, optional)" }
```
- Creates the row and sends the learner a `CLASS_RECOMMENDED_BY_ADMIN` notification linking to the class, in the same transaction. Since 2026-11-28 the message names the class's grade, tutor anonymous ID, up to three topics and next scheduled session; the admin's note is never included.

**GET 200** → `{ recommendations: [{ id, note, createdAt, dismissedAt, learner: { anonymousId, gradeLevel, section } }] }`.
**POST 201** → the created `ClassRecommendation`.
**400** → invalid body.
**404** → class not found, or `learnerId` doesn't resolve to a `STUDENT_LEARNER`.
**409** → this class was already recommended to that learner.
**500** → `{ error }`.

### `GET /api/admin/topic-requests`
List/search all topic requests platform-wide.

**Query params** (all optional): `q` (learner first/last name, anonymous ID, or topic text), `status` (`TopicRequestStatus` enum), `subject` (subject slug string), `scope` (`"public"` | `"directed"`), `page`, `pageSize` (same defaults as users).

**200** → `{ requests: [{ id, subject, gradeLevel, note, status, createdAt, topics: string[], learner: { id, anonymousId, firstName, lastName }, directedTo: { anonymousId } | null, fulfilledClass: { id, code, status, nextSessionAt } | null }], total, page, pageSize }` — real learner name included (admin-only accountability view).
**401** → not an admin.
**500** → `{ error }`.

### `PATCH /api/admin/topic-requests/[id]`
Close or re-open a topic request.

**Body**
```json
{ "status": "OPEN" | "CANCELLED", "reason": "string (≤500 chars, optional)" }
```
- `CANCELLED` allowed from any non-terminal status (`400` if already `CANCELLED`/`FULFILLED`).
- `OPEN` allowed only from `CANCELLED` or `ACCEPTED` (`400` otherwise).
- Always nulls `fulfilledClassId` (the linked class, if any, is left alone).
- Writes an `AuditLog` entry (`TOPIC_REQUEST_STATUS_CHANGE` / `TOPIC_REQUEST`) and notifies the learner, all in one transaction.

**200** → `{ id, status }`.
**400** → invalid state transition or failed validation.
**401** → not an admin. **404** → request not found.
**500** → `{ error }`.

### `GET /api/admin/abuse-reports`
List learner abuse reports, tabbed by status. Requires `role === "ADMIN"` (`401`).

**Query params** (all optional): `status` (`PENDING` default / `RESOLVED` / `DISMISSED`), `targetType` (`TUTOR` / `CLASS` — omit for all), `page` (default `1`), `pageSize` (default `10`, max `100`), `sort` (`createdAt` / `reviewedAt` / `targetType` / `status`) + `dir` (`asc` / `desc`).

**200** → `{ reports: [{ id, targetType, status, details, resolutionNote, createdAt, reviewedAt, violations: string[], reporter: { anonymousId }, class: { id, code, subject, status } | null, tutor: { id, anonymousId } | null }], total, page, pageSize }`.
**500** → `{ error }`.

### `PATCH /api/admin/abuse-reports/[reportId]`
Resolve or dismiss a pending report.

**Body**: `{ "decision": "RESOLVE" | "DISMISS", "resolutionNote": "string (≤500, optional)" }`.
- Sets `status` to `RESOLVED` / `DISMISSED` plus `reviewedById` / `reviewedAt`, writes an `AuditLog` (`REPORT_RESOLVED` / `REPORT_DISMISSED`, target `REPORT`), and notifies the reporter (`REPORT_REVIEWED` → `/learner/reports`), all in one transaction. Does not change any account or class status.

**200** → the updated report.
**400** → invalid body, or the report is not `PENDING`.
**401** → not an admin. **404** → report not found.
**500** → `{ error }`.

### `GET /api/admin/certifications`
List topic certification requests, filtered/sorted/paginated.

**Query params** (all optional): `status` (`PENDING` default / `CERTIFIED` / `REJECTED`), `q` (topic or tutor `anonymousId`, `contains`), `subject` (subject slug string), `sort` (`requested` default / `certified` / `reviewed` / `subject`), `page` (default `1`), `pageSize` (default `10`, max `100`).

**200** → `{ certifications: [{ ...TopicCertification, tutor: { id, anonymousId, firstName, lastName, email } }], total, page, pageSize }` (real identity included — admin-only accountability view). `REJECTED` defaults to newest-reviewed-first.
**401** → not an admin.
**500** → `{ error }`.

### `PATCH /api/admin/certifications/[certificationId]`
Approve or reject a pending certification request.

**Body**
```json
{ "status": "CERTIFIED" | "REJECTED", "reviewNote": "optional feedback (<=500 chars)" }
```
- `CERTIFIED` → sets `status`, stamps `certifiedAt` + `reviewedAt`, clears `reviewNote`, logs `CERTIFICATION_APPROVED`.
- `REJECTED` → sets `status`, stamps `reviewedAt`, stores `reviewNote` (or `null`), clears `certifiedAt`, logs `CERTIFICATION_REJECTED` with the note as `reason`. The row is retained.

**200** → the updated `TopicCertification`.
**400** → certification is not `PENDING`, or failed validation.
**401** → not an admin.
**404** → certification not found.
**500** → `{ error }`.

### `GET /api/admin/registrations`, `PATCH /api/admin/registrations/[userId]`
List the `PENDING` registration queue (`q`, `role`, `gradeLevel`, `page`, `pageSize`, `sort`/`dir` — same paging convention as users) and approve/decline one.

**Body** (`PATCH /[userId]`): `{ "decision": "APPROVE" | "DECLINE", "reason": "string (≤500 chars, optional)" }`.
- `APPROVE` → `status: "ACTIVE"`, notifies the user (`REGISTRATION_APPROVED` → `/dashboard`) and emails them a sign-in link.
- `DECLINE` → `status: "DECLINED"`, stores `reason` as `statusReason`, and emails the applicant the outcome with the reason and a link to `/contact`. No in-app notification (a declined applicant can't sign in to see one — see `/account-declined`).
- The email is sent after the decision is saved; a mail failure is logged and does not fail the request.
- Writes an `AuditLog` entry (`USER_APPROVED` / `USER_DECLINED`).

**400** → target is not `PENDING`, or failed validation. **404** → user not found. **500** → `{ error }`.

### `GET /api/admin/assessment-questions`, `POST /api/admin/assessment-questions`
List (filtered by `subject`, `topic`, `active`, `q`, `page`, `pageSize`) or create a bank question. Always scoped to `origin: "BANK"`.

**POST body**: `{ subject, topic, prompt (5–1000 chars), explanation?: string (≤1000 chars), options: [{ text, isCorrect }] (2–6, exactly one correct) }`.
**201** → the created question (`inUse: false`). **400** → validation error or invalid topic for that subject. Logs `QUESTION_CREATED`.

### `GET`/`PATCH`/`DELETE /api/admin/assessment-questions/[questionId]`
Fetch, edit, retire, or delete one bank question.

- `PATCH` with `prompt`/`explanation`/`options` → **409** if the question is already `inUse` (used in an `AssessmentAttempt` or `SessionTest`) — content can't change after use, only `active` can.
- `PATCH` with `active: false` on a previously-active question → logs `QUESTION_RETIRED`; any other edit logs `QUESTION_UPDATED`.
- `DELETE` → **409** if `inUse`; otherwise hard-deletes and logs `QUESTION_DELETED`.
- **404** → question not found (or not `origin: "BANK"`).

### `GET /api/admin/assessment-questions/coverage`
Per-`(subject, topic)` bank readiness: `[{ subject, topic, activeCount, config: { questionCount, passPercent, minBankSize }, ready, openRequests }]`, one row per curated topic. `ready` is `activeCount >= config.minBankSize`.

### `GET /api/admin/question-requests`, `PATCH /api/admin/question-requests/[requestId]`
List (`status` — `OPEN` default/`RESOLVED`/`DISMISSED`, `subject`, `q`, `page`, `pageSize`) tutor requests for more bank questions on a topic, or resolve one.

**PATCH body**: `{ "status": "RESOLVED" | "DISMISSED", "resolutionNote": "string (≤500 chars, optional)" }`.
- **400** if the request isn't `OPEN`. Notifies the requesting tutor (`QUESTION_REQUEST_RESOLVED` / `QUESTION_REQUEST_DISMISSED` → `/tutor/assessments`). Logs `QUESTION_REQUEST_RESOLVED` either way.

### `GET /api/admin/assessment-attempts`, `GET /api/admin/assessment-attempts/[attemptId]`
Read-only list (`subject`, `topic`, `status`, `q` on tutor anonymous ID, `page`, `pageSize`) and full detail (options + correct answers revealed) of every tutor certification `AssessmentAttempt`. No write routes.

### `GET /api/admin/assessment-configs`
Read the global assessment config: `{ questionCount, passPercent, minBankSize }`.

### `PATCH /api/admin/assessment-configs`
Update one or more of the three global assessment values (applies to every subject/topic).

**Body**: `{ "questionCount": "int 1–50 (optional)", "passPercent": "int 1–100 (optional)", "minBankSize": "int 1–200 (optional)" }` — at least one field required.
**200** → the updated config. **400** → out of range, or no field given. Logs `ASSESSMENT_CONFIG_UPDATED`.

### `GET /api/admin/settings`
List all platform settings.

**200** → `[{ key, value: boolean }, ...]` — one row per key in `PLATFORM_SETTING_KEYS`: `registrationOpen`, `requireCertificationForClassCreation`, `matchingEnabled`, `showTutorRealNames`, `requireRegistrationApproval`, `requireEmailVerification`, `autoCertifyOnAssessmentPass`, `chatbotEnabled`, `sessionTestsEnabled`.
**500** → `{ error }`.

### `PATCH /api/admin/settings`
Update one platform setting (upserts into `PlatformSetting`).

**Body**
```json
{ "key": "registrationOpen" | "requireCertificationForClassCreation" | "matchingEnabled" | "showTutorRealNames" | "requireRegistrationApproval" | "requireEmailVerification" | "autoCertifyOnAssessmentPass" | "chatbotEnabled" | "sessionTestsEnabled", "value": true }
```
**200** → `{ key, value }`.
**400** → invalid key or non-boolean value.
**500** → `{ error }`.

### `GET /api/admin/reports`
Read-only platform breakdown dashboard (Prisma `groupBy` aggregates).

**200**
```json
{
  "usersByRole": [{ "role": "...", "count": 0 }],
  "usersByGradeLevel": [{ "gradeLevel": "...", "count": 0 }],
  "usersByStatus": [{ "status": "...", "count": 0 }],
  "classesBySubject": [{ "subject": "...", "count": 0 }],
  "classesByStatus": [{ "status": "...", "count": 0 }],
  "certificationsByStatus": [{ "status": "...", "count": 0 }],
  "enrollments": { "total": 0, "last30Days": 0, "byDay": [{ "date": "YYYY-MM-DD", "count": 0 }] }
}
```
**500** → `{ error }`.

### `GET /api/admin/audit-log`
Most recent 200 `AuditLog` entries.

**200** → array of `{ id, adminId, admin: { anonymousId, firstName, lastName }, action, targetType, targetId, reason, createdAt }`, newest first.
**500** → `{ error }`.

### `GET /api/admin/chatbot-misses`
`ChatbotMiss` rows grouped by role + normalised message text (aggregation happens
in JS over the most recent 2000 rows — the group key isn't a stored column).

**Query params** (all optional): `role` (`STUDENT_LEARNER` | `STUDENT_TUTOR` | `ADMIN`),
`q` (substring match on the raw message), `sort` (`lastSeen` default | `count` |
`firstSeen`), `dir` (`asc` | `desc`, default `desc`), `page` (default `1`), `pageSize`
(default `25`, max `200`).

**200** → `{ groups: [{ normalized, sample, role, count, firstSeen, lastSeen }], total, page, pageSize }`.
**500** → `{ error }`.

### Session tests (read-only)

- `GET /api/admin/session-tests?subject=&status=&q=&page=&pageSize=` → paginated list, join-flattened to `{ id, title, status, classCode, subject, sessionTopic, scheduledAt, sessionStatus, tutor: {id, anonymousId}, questionCount, attemptCount }`.
- `GET /api/admin/session-tests/[testId]/results` → same shape as the tutor results view.
- `GET /api/admin/session-tests/[testId]/attempts/[attemptId]` → one attempt, double-blind (`learner: {anonymousId}` only).
- No write routes — admins observe, they don't author or publish.

## What Admins Cannot Do

- A standard `ADMIN` cannot view or modify any admin account. A `SUPER_ADMIN` can view all admin accounts and change the status of standard admins, but not of other super admins or of their own account.
- Cannot see the real names of learners/tutors in learner-/tutor-facing peer contexts (double-blind anonymity is preserved everywhere except the admin moderation surfaces above, which exist specifically for accountability/enforcement per RA 10173 compliance design).
- Cannot create classes, enroll in classes, or request certifications themselves — those are tutor/learner-only actions.

## Help & FAQs (`/admin/help`)

- In-portal Help Center: **Jump to** quick links, **step-by-step guides** (approve/decline registrations, review certifications, maintain the question bank, configure assessment rules, moderate classes and appeals, manage subjects & topics), and a **searchable FAQ** accordion covering users, assessment, moderation, settings, analytics, and privacy topics.
- Content is static (`src/lib/help/helpContent.ts`, `ADMIN` entry) rendered by the shared `HelpCenter` component; no API. Also reachable from the topbar `?` button.
