# Changelog

Short, user-facing record of what changed, newest first. The style follows [Keep a Changelog](https://keepachangelog.com/).

- **Adding an entry:** add one line under the current month. Say *what* changed, not how.
- **Details** (files, checks, reasoning) go in the commit message.
- **Parts 1–130** link to the full write-ups in the frozen log, [docs/history/changes-2026.md](docs/history/changes-2026.md), which is no longer updated.

## Unreleased

- Browser tab icon (favicon) now uses the blue Katuwang mark on a transparent background instead of the old green square; it switches to a lighter blue in dark mode where the browser supports SVG icons.
- New `pnpm seed:defense`: the thesis-defense demo. It sets up a demo admin, tutor and learner (the learner enrolled in the tutor's classes) with data on every portal page and a live action for each role, safe to run on the shared cloud database and removable with `--remove --confirm` ([runbook](docs/guides/defense-demo.md)).
- New `pnpm seed:simulate`: fills a database with six months of simulated use (30 tutors, 150 learners, 120 classes with enrollments, pre/post tests, certifications, topic requests, reports and notifications) for demos and testing; `--remove --confirm` takes it all out again ([seeding guide](docs/guides/seeding.md#simulated-history-pnpm-seedsimulate)).
- Render build: a `NODE_ENV` other than `production` now stops the build at its first step with a clear message, instead of failing later with "Error occurred prerendering page" on `/dashboard`, `/_not-found` and `/pending-approval` ([deployment guide](docs/guides/deployment.md#5-environment-variables)).
- User manual brought up to date: forgot-password steps (code → new password, backup-email code, resend), tutor quiz time limit always on (15 min default), admin **Grade changes** queue in the sidebar list, grade-change notifications, encryption-at-rest note, and two new troubleshooting rows ([manual](docs/manual/USER-MANUAL.md)).
- Database encryption at rest: new guide for turning on MariaDB's built-in file encryption (local and self-hosted servers; Aiven already encrypts its storage) and a read-only `pnpm db:encryption` check that reports whether every table is encrypted ([guide](docs/guides/database-encryption.md)).
- Learner portal: **My reports** is its own sidebar tab again (Account group, like the tutor portal) instead of a tab inside Notifications. Old `?view=reports` links and "report reviewed" notifications open it, and a notification now shows the report it is about.
- Dashboards: the right-hand cards stack up under each other, so the empty space beside "This week" is gone.
- Learner and tutor dashboards re-laid out: action buttons in the header, four number tiles, this week beside "Topics to review" / "Worth re-teaching", a pre-test → post-test dot chart by topic (with a subject filter for learners), and compact trend cards ([ADR 0030](docs/decisions/0030-learner-and-tutor-dashboards-carry-analytics.md)).
- Learner and tutor home pages are now "Dashboard" with analytics: learners see average scores by subject and topic, topics to review (with a "Find a class" link) and monthly activity; tutors see learner gain by topic, the questions learners miss most, enrollment trend, classes by status, seats filled and weekly hours ([ADR 0030](docs/decisions/0030-learner-and-tutor-dashboards-carry-analytics.md)).
- Docs restructured: fewer files, one home per topic, numbered decision records, this changelog ([ADR 0028](docs/decisions/0028-docs-layout-diataxis-adrs-changelog.md)).
- New `pnpm docs:api` (generated route list) and `pnpm docs:check` (broken-link check).
- Course submissions (slides, PDFs, Word file) moved to Google Drive, linked from `docs/thesis/submissions.md`.
- Removed 22 security-tooling skills from `.claude/skills/` that were unrelated to Katuwang.
- Docs checked against the code: role references (super admin, profile pictures, recovery email, account deletion, certificates), auth explanation, CLAUDE.md conventions, chatbot, deployment and stale paths corrected.
- `.env.example` points to the new setup guide; four code comments now point to decision records instead of deleted plans.
- Sign-up: when admin approval is on, the applicant now gets an email when their account is approved or declined (with the reason).
- Class page (tutor and learner): session tests and progress moved under the sessions and roster, removing the large empty gaps.
- Notifications now open the exact item (request, class, test, report, appeal, contact message); admin lists show just that item with a "Show all" button. Super admins now get admin notifications too.
- Learner "Upcoming" class tab renamed "Open classes".
- Tutor topic-certification quizzes are always timed (15 minutes by default); answers save as they are picked, and a late submit grades only answers saved in time.
- Grade level changes now need admin approval: students send a request from their profile; admins review it under Review → Grade changes ([ADR 0029](docs/decisions/0029-grade-level-changes-need-admin-approval.md)). New table `grade_level_change_requests`.
- Live-database tests fixed: the recovery-email test matches the current enumeration-safe forgot-password flow, and the scheduling and request-acceptance tests use their own catalog topics instead of a retired one or another file's seed. Run the live-database files with `--no-file-parallelism` (shared database).

## December 2026

- Docs restructure plan (`docs/plans/docs-restructure.md`) ([Part 130](docs/history/changes-2026.md#part-130))
- Compact Level 1 DFD (`docs/reference/dfd/level1-system-simplified.mmd`) ([Part 129](docs/history/changes-2026.md#part-129))
- Module ERDs as standalone `.mmd` files (`docs/reference/erd/mmd/`) ([Part 128](docs/history/changes-2026.md#part-128))
- Simplified use case diagram for the thesis (`docs/reference/use-case-diagram/use-case-diagram-simplified.mmd`) ([Part 127](docs/history/changes-2026.md#part-127))
- Simplified Level 1 DFD for the thesis (`docs/reference/dfd/level1-system-simplified.mmd`) ([Part 126](docs/history/changes-2026.md#part-126))
- Simplified Level 0 DFD for the thesis (`docs/reference/dfd/level0-context-simplified.mmd`) ([Part 125](docs/history/changes-2026.md#part-125))
- Final architecture diagrams from a code audit (`docs/reference/architecture/`) ([Part 124](docs/history/changes-2026.md#part-124))
- Thesis literature map ([Part 123](docs/history/changes-2026.md#part-123))
- User manual ([Part 122](docs/history/changes-2026.md#part-122))
- Data flow diagrams, Level 0 to Level 3 (`docs/reference/dfd/`) ([Part 121](docs/history/changes-2026.md#part-121))
- Full ERD and one ERD per module (`docs/reference/erd/`) ([Part 120](docs/history/changes-2026.md#part-120))
- Blocked requests no longer use up the shared Wi-Fi limit ([Part 119](docs/history/changes-2026.md#part-119))
- Rate limits per device, configurable by env, forms checked before sending ([Part 118](docs/history/changes-2026.md#part-118))
- Demo admin seed script (`scripts/seed-demo-admins.ts`) ([Part 117](docs/history/changes-2026.md#part-117))

## November 2026

- Auto Match: only classes the learner can join, ranked by topic first ([Part 116](docs/history/changes-2026.md#part-116))
- Chatbot: no more confident wrong answers ([Part 115](docs/history/changes-2026.md#part-115))
- Defense demo seed script (`prisma/seedDefenseDemo.ts`) ([Part 114](docs/history/changes-2026.md#part-114))
- Learner overview numbers strip is a card (`a247c25`) ([Part 113](docs/history/changes-2026.md#part-113))
- Tutor profile: info card split from avatar card (`a247c25`) ([Part 112](docs/history/changes-2026.md#part-112))
- Tutor sign-up copy says Grades 7–12 (`feat/ui-ux-batch`) ([Part 111](docs/history/changes-2026.md#part-111))
- Search scope dropdown readable in dark mode (`feat/ui-ux-batch`) ([Part 110](docs/history/changes-2026.md#part-110))
- Wide-screen pass across all portals + no chat widget for admins (`feat/ui-ux-batch`) ([Part 109](docs/history/changes-2026.md#part-109))
- Admin search picker is Tutor / Student / Class (`feat/ui-ux-batch`) ([Part 108](docs/history/changes-2026.md#part-108))
- Tutor's student page fills wide screens (`feat/ui-ux-batch`) ([Part 107](docs/history/changes-2026.md#part-107))
- Class recommendation notifications say more and show a "View class" link (`feat/ui-ux-batch`) ([Part 106](docs/history/changes-2026.md#part-106))
- Sidebar: "Certifications" renamed "Tutor certifications" (`feat/ui-ux-batch`) ([Part 105](docs/history/changes-2026.md#part-105))
- Per-chart analytics filters (`feat/ui-ux-batch`) ([Part 104](docs/history/changes-2026.md#part-104))
- Catalog seed no longer times out on a remote database ([Part 103](docs/history/changes-2026.md#part-103))
- Render deploys apply migrations automatically ([Part 102](docs/history/changes-2026.md#part-102))
- Contact an administrator (`feat/ui-ux-batch`) ([Part 101](docs/history/changes-2026.md#part-101))
- Tutors can report learners (`feat/ui-ux-batch`) ([Part 100](docs/history/changes-2026.md#part-100))
- Time limits for tests and quizzes (`feat/ui-ux-batch`) ([Part 99](docs/history/changes-2026.md#part-99))
- UI/UX batch, phases 1–4 and 7 (`feat/ui-ux-batch`) ([Part 98](docs/history/changes-2026.md#part-98))
- Student ID field is now a 12-digit LRN ([Part 97](docs/history/changes-2026.md#part-97))
- Cleanup script for existing user names ([Part 96](docs/history/changes-2026.md#part-96))
- Name normalization + Zalgo rejection ([Part 95](docs/history/changes-2026.md#part-95))
- Backend request queue (load shedding) ([Part 94](docs/history/changes-2026.md#part-94))
- Health endpoint requires a cron secret ([Part 93](docs/history/changes-2026.md#part-93))
- Report generation — all 3 portals (PDF + CSV) ([Part 92](docs/history/changes-2026.md#part-92))
- Input sanitization audit + High/Medium fixes ([Part 91](docs/history/changes-2026.md#part-91))
- Learner dashboard: enrolled count + reading order (`fix/learner-dashboard-count-order`) ([Part 90](docs/history/changes-2026.md#part-90))
- Philippine K–12 Subject & Topic Database (Grades 7–12) ([Part 89](docs/history/changes-2026.md#part-89))

## October 2026

- Separate Date and Time Form Inputs (`fix/separate-time-date-inputs`) ([Part 88](docs/history/changes-2026.md#part-88))
- Comprehensive Question Bank Expansion (15 questions/topic across 155 topics) ([Part 87](docs/history/changes-2026.md#part-87))
- Grade-Based Tutor Teaching and Student Enrollment Restrictions ([Part 86](docs/history/changes-2026.md#part-86))

## September 2026

- `docs/README.md` / `docs/plans/README.md` de-duplication ([Part 85](docs/history/changes-2026.md#part-85))
- Full documentation audit — repo-wide ([Part 84](docs/history/changes-2026.md#part-84))
- Landing Story visuals use the app's real components ([Part 83](docs/history/changes-2026.md#part-83))
- Landing page → 10 Story ([Part 82](docs/history/changes-2026.md#part-82))
- Landing timetable reuses project components ([Part 81](docs/history/changes-2026.md#part-81))
- Landing page — 04 Timetable implemented ([Part 80](docs/history/changes-2026.md#part-80))
- Landing page — 10 design prototypes ([Part 79](docs/history/changes-2026.md#part-79))
- Landing page redesign — plan ([Part 78](docs/history/changes-2026.md#part-78))
- Deploy-essentials seed script ([Part 77](docs/history/changes-2026.md#part-77))
- Platform logo assets ([Part 76](docs/history/changes-2026.md#part-76))
- Admin recommends a class to a learner ([Part 75](docs/history/changes-2026.md#part-75))
- Change password (self-service) ([Part 74](docs/history/changes-2026.md#part-74))
- Privacy Policy page ([Part 73](docs/history/changes-2026.md#part-73))
- Email verification (optional gate) ([Part 72](docs/history/changes-2026.md#part-72))
- 9/11 tutor/learner bug-fix batch ([Part 71](docs/history/changes-2026.md#part-71))
- `docs/reference/` refresh ([Part 70](docs/history/changes-2026.md#part-70))
- `docs/` reorganisation ([Part 69](docs/history/changes-2026.md#part-69))
- `<Modal>` shell with focus trap (component-reuse R3) ([Part 68](docs/history/changes-2026.md#part-68))
- `<PromptDialog>` (component-reuse R2) ([Part 67](docs/history/changes-2026.md#part-67))
- `AuditLogTable` + `ChatbotMissesTable` use `SortableTh` (component-reuse R6) ([Part 66](docs/history/changes-2026.md#part-66))
- `<LoadingRow>` + `<EmptyState>` (component-reuse R4) ([Part 65](docs/history/changes-2026.md#part-65))
- `violationLabel()` + `<AuditLogLink>` (component-reuse R8) ([Part 64](docs/history/changes-2026.md#part-64))
- `<SearchInput>` component (repeated-markup C4) ([Part 63](docs/history/changes-2026.md#part-63))
- `<StatCard>` component (repeated-markup C1) ([Part 62](docs/history/changes-2026.md#part-62))
- `gradeLabel()` / `gradeSection()` helpers (repeated-markup C3) ([Part 61](docs/history/changes-2026.md#part-61))
- `<BackLink>` component (repeated-markup C2) ([Part 60](docs/history/changes-2026.md#part-60))
- Design-review fixes (`docs/reviews/design-review-2026-09-10.md`), part 2 ([Part 59](docs/history/changes-2026.md#part-59))
- Design-review fixes (`docs/reviews/design-review-2026-09-10.md`), part 1 ([Part 58](docs/history/changes-2026.md#part-58))
- Security-review fixes (`docs/reviews/security-review-2026-09-09.md`) ([Part 57](docs/history/changes-2026.md#part-57))
- Clean-code cleanup backlog (`docs/reviews/clean-code-review-2026-09-09.md`) ([Part 56](docs/history/changes-2026.md#part-56))
- Learner reports for tutors & classes ([Part 55](docs/history/changes-2026.md#part-55))
- Minimalist scrollbars, app-wide ([Part 54](docs/history/changes-2026.md#part-54))
- Admin portal fixes (`docs/plans/admin-portal-fixes.txt`) ([Part 53](docs/history/changes-2026.md#part-53))
- Learner portal fixes (`docs/plans/leaner-portal-fixes.txt`) ([Part 52](docs/history/changes-2026.md#part-52))
- Dev — Chart Lab page (`/dev/charts`) ([Part 48](docs/history/changes-2026.md#part-48))
- Chart fix — phantom post score + pre/post order on the pre-vs-post charts ([Part 47](docs/history/changes-2026.md#part-47))
- Seed — session pre/post-test results sized for every chart ([Part 46](docs/history/changes-2026.md#part-46))
- UI fix — tutor dashboard stat cards: label/value stacked, not inline ([Part 45](docs/history/changes-2026.md#part-45))
- fixes.md Phase 6 — class appeals notify admins ([Part 44](docs/history/changes-2026.md#part-44))
- fixes.md Phase 5 — "Topic request" → "Class request" (UI copy only) ([Part 43](docs/history/changes-2026.md#part-43))
- fixes.md Phase 4c — tutor dashboard polish + weekly timetable + profile edit page ([Part 42](docs/history/changes-2026.md#part-42))
- fixes.md Phase 4b — tutor topic-request tabs, search, cert-gate, open assessments ([Part 41](docs/history/changes-2026.md#part-41))
- fixes.md Phase 4a — admin tables + tutor profile (no schema) ([Part 40](docs/history/changes-2026.md#part-40))
- fixes.md Phase 3 — shared building blocks (no schema) ([Part 39](docs/history/changes-2026.md#part-39))
- fixes.md Phase 2 — small UI polish (no schema) ([Part 38](docs/history/changes-2026.md#part-38))
- fixes.md Phase 1 — confirmed bugs & class-lifecycle guardrails ([Part 37](docs/history/changes-2026.md#part-37))
- Docs — fixes.txt backlog audit + phase plan ([Part 36](docs/history/changes-2026.md#part-36))
- Bug fix — tutor Edit Class session modals: nested `<form>` + modal closing itself ([Part 35](docs/history/changes-2026.md#part-35))
- Docs — deployment plan ([Part 34](docs/history/changes-2026.md#part-34))
- Sept 5 fixes — 9-item bug/UX batch ([Part 31](docs/history/changes-2026.md#part-31))
- Chatbot v1.1 — usability pass (admin misses review + matching robustness + KB growth) ([Part 30](docs/history/changes-2026.md#part-30))
- Session pre/post-tests (`docs/plans/pre-test-post-test-plan.md`) ([Part 29](docs/history/changes-2026.md#part-29))
- Working global search + learner Tutor browsing ([Part 28](docs/history/changes-2026.md#part-28))
- Role-based Help & FAQs pages ([Part 26](docs/history/changes-2026.md#part-26))
- Admin-editable subjects & topics (SubjectArea enum → tables) ([Part 25](docs/history/changes-2026.md#part-25))
- Sortable table headers on the admin list pages ([Part 24](docs/history/changes-2026.md#part-24))
- Tutor appeals for suspended/banned classes ([Part 23](docs/history/changes-2026.md#part-23))
- Declined-registration state (`DECLINED` account status) ([Part 22](docs/history/changes-2026.md#part-22))
- Registration Approvals — role + grade-level filters ([Part 21](docs/history/changes-2026.md#part-21))
- Docs — Chatbot Assistant workflow reference ([Part 20](docs/history/changes-2026.md#part-20))
- Chatbot Assistant module (intent-based, no LLM) ([Part 19](docs/history/changes-2026.md#part-19))
- Notification system expansion — cross-module events, topbar bell dropdown + unread dot, admin parity ([Part 18](docs/history/changes-2026.md#part-18))
- Schema — drop the dormant `TopicAssessmentConfig` ([Part 17](docs/history/changes-2026.md#part-17))
- Process — TODO pruning + mandatory TOTEST updates ([Part 16](docs/history/changes-2026.md#part-16))
- Global assessment config (replaces per-topic config) ([Part 15](docs/history/changes-2026.md#part-15))
- Pending-approval page for unapproved logins ([Part 14](docs/history/changes-2026.md#part-14))
- Dev fix — Data Factory "Create users" now really registers ([Part 13](docs/history/changes-2026.md#part-13))
- UI fix — mobile nav is now a slide-in drawer ([Part 12](docs/history/changes-2026.md#part-12))
- Admin UI improvements (TODO.txt open items) ([Part 11](docs/history/changes-2026.md#part-11))
- Dev tooling — Data Factory page + API ([Part 10](docs/history/changes-2026.md#part-10))
- Docs — Module 01 answered copy as .docx, in the original module layout ([Part 9](docs/history/changes-2026.md#part-9))
- Docs — Module 01 completed answer set ([Part 8](docs/history/changes-2026.md#part-8))
- Email mailer (Nodemailer + SMTP) + password-reset email ([Part 7](docs/history/changes-2026.md#part-7))
- Dependency security bump (`pnpm audit` fixes) ([Part 6](docs/history/changes-2026.md#part-6))
- Topic Requests v2 — public/directed, accept-to-class, notifications, admin moderation ([Part 5](docs/history/changes-2026.md#part-5))
- Style — soften global type weight ([Part 4](docs/history/changes-2026.md#part-4))
- Docs — assessment plan ([Part 3](docs/history/changes-2026.md#part-3))
- Assessment-taking system (question bank + auto-graded quizzes) ([Part 2](docs/history/changes-2026.md#part-2))
- Bug fix — Admin "Registration Approvals" crash ([Part 1](docs/history/changes-2026.md#part-1))
