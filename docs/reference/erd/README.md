# Katuwang ERDs

Hand-drawn Mermaid ERDs of `prisma/schema.prisma`: one full diagram and one per module.
Checked against the schema on 2026-12-03 (38 tables, 57 foreign keys, 23 enums): every table, column,
type, key, nullability and relationship cardinality matches.

These files are maintained by hand. `../erd.md` / `../erd.mmd` are the older auto-generated views from
`prisma-erd-generator` (overwritten by `npx prisma generate`).

| File | Module | Tables in the module |
|---|---|---|
| [00-full-erd.md](00-full-erd.md) | All | All 38 |
| [01-user-management.md](01-user-management.md) | 1. User Management | User, TutorProfile, PasswordResetToken, VerificationToken, RecoveryEmailToken, RecoveryChallenge, IdCounter, Notification, ContactMessage |
| [02-session-management.md](02-session-management.md) | 2. Session Management | TutorClass, ClassTopic, ClassSession, ClassEnrollment, CompletionCertificate, ClassAppeal, Report, ReportViolation |
| [03-tutor-matching.md](03-tutor-matching.md) | 3. Tutor Matching | TopicRequest, TopicRequestTopic, TopicRequestSlot, TopicRequestHistory, ClassRecommendation |
| [04a-assessment-tutor-qualification.md](04a-assessment-tutor-qualification.md) | 4a. Assessment: tutor qualification | AssessmentQuestion, AssessmentOption, AssessmentAttempt, AssessmentAttemptItem, TopicCertification, QuestionRequest |
| [04b-assessment-session-tests.md](04b-assessment-session-tests.md) | 4b. Assessment: learner pre/post tests | SessionTest, SessionTestQuestion, SessionTestAttempt, SessionTestAttemptItem |
| [05-chatbot.md](05-chatbot.md) | 5. Chatbot Assistant | ChatbotMiss |
| [06-analytics-administration.md](06-analytics-administration.md) | 6. Analytics & Administration | AuditLog, PlatformSetting, SeedDataRebuild |
| [07-curriculum-catalog.md](07-curriculum-catalog.md) | Shared catalog | Subject, Topic |

Every table belongs to exactly one module. Module diagrams also draw **context tables** from other
modules (only the columns that matter there) so each diagram's relationships are complete.

## Notation

Crow's foot, as Mermaid draws it. Each line reads `Parent <parent side>--<child side> Child : "fkColumn"`.

| Symbol | Meaning | Used when the child's FK is… |
|---|---|---|
| `\|\|` (parent side) | exactly one parent | required (`String`) |
| `\|o` (parent side) | zero or one parent | nullable (`String?`) |
| `o{` (child side) | zero or many children | not unique |
| `o\|` (child side) | zero or one child (1:1) | `@unique` |

Column keys: `PK` primary key, `FK` foreign key, `UK` single-column unique. `"nullable"` marks optional
columns. `text` = `String @db.Text`. Enum-typed columns show the enum name as their type (enums are not
tables, so they aren't drawn as entities).

## Relationships that are not 1:N

- `User` 1 — 0..1 `TutorProfile` (`TutorProfile.userId` is unique).
- `ClassSession` 1 — 0..1 `SessionTest` (`SessionTest.sessionId` is unique).
- `AssessmentQuestion` self-reference: a version points at the version it replaced (`previousVersionId`).
- Many-to-many, resolved by a join table: learner ↔ class (`ClassEnrollment`), session test ↔ question (`SessionTestQuestion`).

## Columns that look like FKs but are not

No line is drawn for these, because the schema declares no relation:

- Subject/topic **names** stored as strings in `TutorClass`, `ClassTopic`, `ClassSession`, `TopicRequest`, `TopicRequestTopic`, `AssessmentQuestion`, `AssessmentAttempt`, `TopicCertification`, `QuestionRequest`, `CompletionCertificate` (see module 7).
- `TopicRequestHistory.actorId`, `SeedDataRebuild.adminId`, and the polymorphic `AuditLog.targetType` + `targetId`.

## Composite unique keys

| Table | Unique on |
|---|---|
| TopicCertification | tutorProfileId, subject, topic |
| Topic | subjectId, name |
| ClassTopic | classId, topic |
| ClassEnrollment | classId, learnerId |
| TopicRequestTopic | requestId, topic |
| ClassRecommendation | classId, learnerId |
| AssessmentQuestion | previousVersionId, version |
| AssessmentOption | questionId, position |
| AssessmentAttempt | tutorProfileId, subject, topic, attemptNo |
| AssessmentAttemptItem | attemptId, position · attemptId, questionId |
| QuestionRequest | tutorProfileId, subject, topic |
| ReportViolation | reportId, type |
| SessionTestQuestion | sessionTestId, position · sessionTestId, questionId |
| SessionTestAttempt | sessionTestId, learnerId, kind |
| SessionTestAttemptItem | attemptId, position · attemptId, questionId |
| CompletionCertificate | classId, learnerId |

## Standalone Mermaid files

Each diagram is also saved on its own as a `.mmd` file in [`mmd/`](mmd/), with the same name as its `.md` page (e.g. `mmd/01-user-management.mmd`), for tools that open Mermaid source directly. The `.md` page is the source: when a diagram changes, update both.
