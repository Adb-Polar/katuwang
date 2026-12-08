# Katuwang Data Flow Diagrams (Level 0 – Level 3)

Built from the code on branch `feat/device-rate-limiting`: the 110 API routes in `src/app/api/**/route.ts`
and the `src/lib` helpers they call. Data stores map to the tables in
[`../erd/`](../erd/README.md). Not covered: `/api/dev` (dev-only, returns 404 in production) and
`/api/health` (liveness probe, no data).

| File | Level | Content |
|---|---|---|
| [00-level0-context.md](00-level0-context.md) | 0 | Context diagram: the whole system as one process |
| [01-level1-system.md](01-level1-system.md) | 1 | The seven modules as processes 1.0–7.0 |
| [m1-user-management.md](m1-user-management.md) | 2, 3 | 1.0 User Management |
| [m2-session-management.md](m2-session-management.md) | 2, 3 | 2.0 Session Management |
| [m3-tutor-matching.md](m3-tutor-matching.md) | 2, 3 | 3.0 Tutor Matching |
| [m4-assessment.md](m4-assessment.md) | 2, 3 | 4.0 Assessment (tutor qualification + learner pre/post tests) |
| [m5-chatbot.md](m5-chatbot.md) | 2, 3 | 5.0 Chatbot Assistant |
| [m6-analytics-administration.md](m6-analytics-administration.md) | 2, 3 | 6.0 Analytics & Administration |
| [m7-curriculum-catalog.md](m7-curriculum-catalog.md) | 2, 3 | 7.0 Curriculum Catalog |

## Notation (Gane & Sarson, drawn in Mermaid)

| Shape | Element | ID |
|---|---|---|
| Rectangle, bold border | External entity | `E1`–`E7` |
| Rounded rectangle | Process | `1.0` (level 1), `1.2` (level 2), `1.2.3` (level 3) |
| Cylinder | Data store | `D1`–`D24` |
| Labelled arrow | Data flow | — |

Rules followed:
- Every flow touches at least one process. No flow runs directly between two stores, two externals,
  or an external and a store.
- **Balancing:** a child diagram has the same external entities and data stores as its parent process.
  Flows may be split into finer flows but none are added or dropped.
- Arrow direction: **store → process** is a read, **process → store** is a write (create/update/delete).
- Every protected route first checks the session (role, account status, session version) against
  `D1 Users`. That check is drawn once, in 1.2 Authenticate, and not repeated on every diagram.

## External entities

| ID | Entity | Who/what |
|---|---|---|
| E1 | Guest / Applicant | Anyone not signed in: registering, signing in, recovering an account, using the contact form |
| E2 | Student Learner | `STUDENT_LEARNER` |
| E3 | Student Tutor | `STUDENT_TUTOR` |
| E4 | Administrator | `ADMIN` and `SUPER_ADMIN` (only a super admin manages other admins) |
| E5 | Email Service | SMTP server behind `src/lib/mail.ts` |
| E6 | File Storage (UploadThing) | Stores profile pictures; calls back on upload, deletes on request |
| E7 | Job Scheduler | Optional HTTP scheduler that POSTs to `/api/internal/certificate-jobs` with a bearer secret |

## Data stores

| ID | Store | Tables |
|---|---|---|
| D1 | Users | `User`, `TutorProfile`, `IdCounter` |
| D2 | Auth Tokens | `VerificationToken`, `PasswordResetToken`, `RecoveryEmailToken`, `RecoveryChallenge` |
| D3 | Notifications | `Notification` |
| D4 | Contact Messages | `ContactMessage` |
| D5 | Curriculum Catalog | `Subject`, `Topic` |
| D6 | Classes | `TutorClass`, `ClassTopic` |
| D7 | Class Sessions | `ClassSession` |
| D8 | Enrollments | `ClassEnrollment` |
| D9 | Completion Certificates | `CompletionCertificate` |
| D10 | Class Appeals | `ClassAppeal` |
| D11 | Abuse Reports | `Report`, `ReportViolation` |
| D12 | Topic Requests | `TopicRequest`, `TopicRequestTopic`, `TopicRequestSlot`, `TopicRequestHistory` |
| D13 | Class Recommendations | `ClassRecommendation` |
| D14 | Question Bank | `AssessmentQuestion`, `AssessmentOption` |
| D15 | Qualifying Attempts | `AssessmentAttempt`, `AssessmentAttemptItem` |
| D16 | Topic Certifications | `TopicCertification` |
| D17 | Question Requests | `QuestionRequest` |
| D18 | Session Tests | `SessionTest`, `SessionTestQuestion` |
| D19 | Session Test Attempts | `SessionTestAttempt`, `SessionTestAttemptItem` |
| D20 | Chatbot Misses | `ChatbotMiss` |
| D21 | Audit Log | `AuditLog` |
| D22 | Platform Settings | `PlatformSetting` |
| D23 | Seed Rebuild Archive | `SeedDataRebuild` |
| D24 | Rate-limit Counters | In-memory windows in `src/lib/rateLimit.ts` (not a database table) |

All 38 tables belong to exactly one store.
