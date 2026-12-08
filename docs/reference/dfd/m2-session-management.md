# DFD — Module 2: Manage Classes & Sessions

Process 2.0 covers the life of a class from creation to completion. A tutor creates a class with its
sessions, edits or deletes it, and reschedules, completes, cancels or deletes single sessions. Learners
browse classes and enroll or withdraw. A tutor sees a roster of their learners. Completing a class issues
completion certificates; the certificate PDF is emailed by a background job, an external scheduler or an
admin retry. Admins suspend, ban or reinstate classes and decide tutors' appeals. Learners report tutors
or classes, tutors report learners, and admins resolve or dismiss those reports.
Routes: `classes`, `classes/[classId]/enroll`, `tutor/classes`, `tutor/classes/[classId]`,
`tutor/classes/[classId]/sessions*`, `tutor/classes/[classId]/appeal`, `tutor/schedule`, `tutor/students`,
`certificates`, `certificates/[certificateId]/download`, `internal/certificate-jobs`,
`admin/completion-certificates/[certificateId]/retry`, `admin/classes`, `admin/classes/[classId]`,
`admin/class-appeals*`, `learner/reports`, `tutor/reports`, `admin/abuse-reports*`.
Notation and IDs: [README.md](README.md). Parent diagram: [01-level1-system.md](01-level1-system.md).

## Level 2 — 2.0 Manage Classes & Sessions

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E7["E7 Job Scheduler"]:::ext

    P2_1("2.1<br/>Create & Edit Classes"):::proc
    P2_2("2.2<br/>Schedule Sessions"):::proc
    P2_3("2.3<br/>Enroll & Withdraw Learners"):::proc
    P2_4("2.4<br/>Close Class &<br/>Issue Certificates"):::proc
    P2_5("2.5<br/>Moderate Classes & Appeals"):::proc
    P2_6("2.6<br/>File & Review Abuse Reports"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D9[("D9 Completion Certificates")]:::store
    D10[("D10 Class Appeals")]:::store
    D11[("D11 Abuse Reports")]:::store
    D12[("D12 Topic Requests")]:::store
    D16[("D16 Topic Certifications")]:::store
    D18[("D18 Session Tests")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    %% ── 2.1 Create & Edit Classes ──
    E3 -->|"class details, edits,<br/>delete request"| P2_1
    P2_1 -->|"saved class,<br/>own classes, rosters"| E3
    D1 -->|"tutor grade, picture,<br/>learner anonymous IDs"| P2_1
    P2_1 -->|"class code counter"| D1
    D5 -->|"active subjects, topics"| P2_1
    D16 -->|"certified topics"| P2_1
    D22 -->|"picture rule,<br/>certification switch"| P2_1
    D6 -->|"class records"| P2_1
    P2_1 -->|"new, edited, deleted class"| D6
    D7 -->|"booked sessions,<br/>session topics"| P2_1
    P2_1 -->|"initial sessions,<br/>cascade delete"| D7
    D8 -->|"enrollment counts, roster"| P2_1
    D12 -->|"linked requests"| P2_1
    P2_1 -->|"requests reopened"| D12
    D18 -->|"existing session tests"| P2_1
    P2_1 -->|"appeals cascade-deleted"| D10
    P2_1 -->|"request reopened notice"| D3

    %% ── 2.2 Schedule Sessions ──
    E3 -->|"new, changed,<br/>deleted session"| P2_2
    P2_2 -->|"saved session,<br/>busy schedule"| E3
    D1 -->|"tutor profile"| P2_2
    D6 -->|"class status, topics"| P2_2
    D7 -->|"class and tutor sessions"| P2_2
    P2_2 -->|"new, updated,<br/>deleted session"| D7
    D8 -->|"enrollment count"| P2_2
    D18 -->|"session test"| P2_2
    P2_2 -->|"pretest closed"| D18

    %% ── 2.3 Enroll & Withdraw Learners ──
    E2 -->|"browse filters,<br/>enroll / unenroll"| P2_3
    P2_3 -->|"class list, my classes,<br/>enrollment result"| E2
    E3 -->|"roster filters"| P2_3
    P2_3 -->|"student roster"| E3
    D1 -->|"learner grade, picture,<br/>tutor status, anonymous IDs"| P2_3
    D5 -->|"subject names"| P2_3
    D6 -->|"classes"| P2_3
    P2_3 -->|"expired suspensions lifted"| D6
    D7 -->|"sessions"| P2_3
    D8 -->|"enrollments"| P2_3
    P2_3 -->|"enroll / withdraw record"| D8
    D12 -->|"open and linked requests"| P2_3
    P2_3 -->|"request enrolled / reverted"| D12
    D16 -->|"tutor certified topics"| P2_3
    D22 -->|"real-name switch,<br/>picture rule"| P2_3
    P2_3 -->|"enrollment notice"| D3

    %% ── 2.4 Close Class & Issue Certificates ──
    E3 -->|"complete / cancel class"| P2_4
    P2_4 -->|"closed class"| E3
    E2 -->|"certificate filters,<br/>download request"| P2_4
    P2_4 -->|"my certificates, PDF"| E2
    E4 -->|"certificate filters,<br/>delivery retry"| P2_4
    P2_4 -->|"certificate list,<br/>retry result"| E4
    E7 -->|"job trigger (bearer secret)"| P2_4
    P2_4 -->|"processed / sent counts"| E7
    P2_4 -->|"certificate email + PDF"| E5
    D1 -->|"names, learner email"| P2_4
    D5 -->|"subject name"| P2_4
    D6 -->|"live class"| P2_4
    P2_4 -->|"status, completedAt"| D6
    D7 -->|"session statuses"| P2_4
    P2_4 -->|"open sessions closed"| D7
    D8 -->|"active enrollments"| P2_4
    D9 -->|"certificates, due jobs"| P2_4
    P2_4 -->|"certificates, PDF,<br/>email status"| D9
    D12 -->|"linked requests"| P2_4
    P2_4 -->|"requests fulfilled / reopened"| D12
    P2_4 -->|"pretests closed"| D18
    P2_4 -->|"completed / cancelled notices"| D3

    %% ── 2.5 Moderate Classes & Appeals ──
    E4 -->|"suspend, ban, reinstate,<br/>appeal decision"| P2_5
    P2_5 -->|"class list, appeals"| E4
    E3 -->|"appeal reason"| P2_5
    P2_5 -->|"filed appeal"| E3
    D1 -->|"tutor names, admin IDs"| P2_5
    D6 -->|"classes"| P2_5
    P2_5 -->|"class status, suspension"| D6
    D7 -->|"session times"| P2_5
    D8 -->|"enrollments"| P2_5
    D10 -->|"appeals"| P2_5
    P2_5 -->|"new, reviewed appeals"| D10
    D12 -->|"linked requests"| P2_5
    P2_5 -->|"requests reopened on ban"| D12
    P2_5 -->|"moderation notices"| D3
    P2_5 -->|"moderation entries"| D21

    %% ── 2.6 File & Review Abuse Reports ──
    E2 -->|"tutor / class report"| P2_6
    P2_6 -->|"my reports"| E2
    E3 -->|"learner report"| P2_6
    P2_6 -->|"my reports"| E3
    E4 -->|"resolve / dismiss"| P2_6
    P2_6 -->|"report queue"| E4
    D1 -->|"report target, admin IDs"| P2_6
    D6 -->|"reported class"| P2_6
    D8 -->|"reporter's enrollments"| P2_6
    D11 -->|"reports"| P2_6
    P2_6 -->|"new, reviewed reports"| D11
    P2_6 -->|"report notices"| D3
    P2_6 -->|"moderation entries"| D21
```

| Process | What it does | Routes (METHOD path) |
|---|---|---|
| 2.1 Create & Edit Classes | Creates a class with its first sessions, edits class details (subject, topics, grade, capacity, place, publish flag), deletes a class that never had enrollments or tests, lists the tutor's own classes with rosters | `GET /api/tutor/classes`, `POST /api/tutor/classes`, `PATCH /api/tutor/classes/[classId]` (detail edits), `DELETE /api/tutor/classes/[classId]` |
| 2.2 Schedule Sessions | Adds, reschedules, cancels, completes or deletes one session, guarding against overlaps in the tutor's own timetable; shows the tutor's busy slots | `POST /api/tutor/classes/[classId]/sessions`, `PATCH /api/tutor/classes/[classId]/sessions/[sessionId]`, `DELETE /api/tutor/classes/[classId]/sessions/[sessionId]`, `GET /api/tutor/schedule` |
| 2.3 Enroll & Withdraw Learners | Lists browsable and enrolled classes for a learner, enrolls or withdraws the learner, keeps linked topic requests in step, lists a tutor's learners | `GET /api/classes`, `POST /api/classes/[classId]/enroll`, `DELETE /api/classes/[classId]/enroll`, `GET /api/tutor/students` |
| 2.4 Close Class & Issue Certificates | Completes or cancels a class, cascades to sessions, tests, requests and learners, issues certificates, generates and emails certificate PDFs, lists and serves certificates, re-queues failed deliveries | `PATCH /api/tutor/classes/[classId]` (status COMPLETED / CANCELLED), `GET /api/certificates`, `GET /api/certificates/[certificateId]/download`, `POST /api/internal/certificate-jobs`, `POST /api/admin/completion-certificates/[certificateId]/retry` |
| 2.5 Moderate Classes & Appeals | Lists all classes for admins, suspends / bans / reinstates a class, takes a tutor's appeal and records the admin's decision | `GET /api/admin/classes`, `PATCH /api/admin/classes/[classId]`, `POST /api/tutor/classes/[classId]/appeal`, `GET /api/admin/class-appeals`, `PATCH /api/admin/class-appeals/[appealId]` |
| 2.6 File & Review Abuse Reports | Takes a learner's report on a tutor or class and a tutor's report on a learner, alerts admins, lists reporters' own reports and the admin queue, records the decision | `GET, POST /api/learner/reports`, `GET, POST /api/tutor/reports`, `GET /api/admin/abuse-reports`, `PATCH /api/admin/abuse-reports/[reportId]` |

## Level 3 — 2.1 Create & Edit Classes

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext

    P2_1_1("2.1.1<br/>Validate Teaching Scope"):::proc
    P2_1_2("2.1.2<br/>Create Class & Sessions"):::proc
    P2_1_3("2.1.3<br/>Edit Class Details"):::proc
    P2_1_4("2.1.4<br/>Delete Unused Class"):::proc
    P2_1_5("2.1.5<br/>List Tutor's Classes"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D10[("D10 Class Appeals")]:::store
    D12[("D12 Topic Requests")]:::store
    D16[("D16 Topic Certifications")]:::store
    D18[("D18 Session Tests")]:::store
    D22[("D22 Platform Settings")]:::store

    E3 -->|"class details,<br/>initial sessions"| P2_1_2
    E3 -->|"detail edits"| P2_1_3
    E3 -->|"delete request"| P2_1_4
    E3 -->|"status filter"| P2_1_5
    P2_1_2 -->|"created class"| E3
    P2_1_3 -->|"updated class"| E3
    P2_1_4 -->|"delete result"| E3
    P2_1_5 -->|"own classes, rosters"| E3

    P2_1_2 -->|"subject, grade, topics"| P2_1_1
    P2_1_3 -->|"resulting scope"| P2_1_1
    P2_1_1 -->|"scope verdict"| P2_1_2
    P2_1_1 -->|"scope verdict"| P2_1_3
    D1 -->|"tutor grade, picture"| P2_1_1
    D5 -->|"active subjects, topics"| P2_1_1
    D16 -->|"certified topics"| P2_1_1
    D22 -->|"picture rule,<br/>certification switch"| P2_1_1

    D7 -->|"tutor's booked sessions"| P2_1_2
    P2_1_2 -->|"class code counter"| D1
    P2_1_2 -->|"new class, topics"| D6
    P2_1_2 -->|"initial sessions"| D7

    D6 -->|"current class"| P2_1_3
    D7 -->|"session topics"| P2_1_3
    D8 -->|"active enrollment count"| P2_1_3
    D12 -->|"promised subject, topics"| P2_1_3
    P2_1_3 -->|"updated details, topics"| D6

    D6 -->|"class owner"| P2_1_4
    D8 -->|"enrollment history"| P2_1_4
    D18 -->|"session tests"| P2_1_4
    D12 -->|"accepted requests"| P2_1_4
    P2_1_4 -->|"requests reopened, history"| D12
    P2_1_4 -->|"request reopened notice"| D3
    P2_1_4 -->|"class deleted"| D6
    P2_1_4 -->|"sessions cascade-deleted"| D7
    P2_1_4 -->|"appeals cascade-deleted"| D10

    D1 -->|"tutor profile,<br/>learner anonymous IDs"| P2_1_5
    D6 -->|"tutor's classes"| P2_1_5
    D7 -->|"sessions"| P2_1_5
    D8 -->|"active enrollments"| P2_1_5
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 2.1.1 Validate Teaching Scope | Checks target grade is not above the tutor's grade, subject and topics are active catalog entries for that grade, and (when `requireCertificationForClassCreation` is on) the tutor is CERTIFIED for every topic. Also blocks publishing without a profile picture when the picture rule requires it | `src/lib/classTeachingPolicy.ts:classTeachingError`, `src/lib/profilePicturePolicy.ts:profilePictureActionError`, `src/lib/subjects.ts:subjectExists/topicExists` |
| 2.1.2 Create Class & Sessions | Normalizes and de-duplicates topics, requires each session topic to be a class topic, rejects past or mutually overlapping sessions, takes the next `C-XXXX` code, then under the tutor-profile lock rechecks overlaps with the tutor's other sessions and creates the class with nested topics and sessions | `POST /api/tutor/classes`; `src/lib/idGenerator.ts:generateClassCode`, `src/lib/classSessions.ts:hasInternalOverlap/hasSessionOverlap`, `src/lib/classLocks.ts:lockTutorSchedule` |
| 2.1.3 Edit Class Details | Rejects edits to SUSPENDED/BANNED classes, needs a location or meeting link, keeps capacity at or above active enrollments, blocks removing a topic used by a session, and keeps the subject and every topic promised to linked topic requests; writes the class and replaces its topic rows | `PATCH /api/tutor/classes/[classId]` (no `status`); `src/lib/requestTopicCoverage.ts:missingRequestedTopics` |
| 2.1.4 Delete Unused Class | Under the class lock, allows delete only with no enrollment history and no session tests; reopens ACCEPTED linked requests (with history row) and notifies those learners, then deletes the class (DB cascades sessions, topics, appeals, recommendations) | `DELETE /api/tutor/classes/[classId]`; `src/lib/updateTopicRequest.ts:updateTopicRequest`, `src/lib/notifications.ts:notify` |
| 2.1.5 List Tutor's Classes | Returns the tutor's classes (optional status filter) with sessions and active enrollments; learners appear only as `id`, `anonymousId`, grade, section | `GET /api/tutor/classes` |

## Level 3 — 2.2 Schedule Sessions

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext

    P2_2_1("2.2.1<br/>Verify Class Ownership"):::proc
    P2_2_2("2.2.2<br/>Check Session Conflicts"):::proc
    P2_2_3("2.2.3<br/>Add Session"):::proc
    P2_2_4("2.2.4<br/>Update Session"):::proc
    P2_2_5("2.2.5<br/>Delete Session"):::proc
    P2_2_6("2.2.6<br/>Show Busy Schedule"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D18[("D18 Session Tests")]:::store

    E3 -->|"new, changed,<br/>deleted session"| P2_2_1
    D1 -->|"tutor profile"| P2_2_1
    D6 -->|"class owner, status, topics"| P2_2_1
    P2_2_1 -->|"new session details"| P2_2_3
    P2_2_1 -->|"session changes"| P2_2_4
    P2_2_1 -->|"session to delete"| P2_2_5

    P2_2_3 -->|"proposed time"| P2_2_2
    P2_2_4 -->|"proposed time"| P2_2_2
    P2_2_2 -->|"overlap result"| P2_2_3
    P2_2_2 -->|"overlap result"| P2_2_4
    D7 -->|"tutor's scheduled sessions"| P2_2_2

    P2_2_3 -->|"new session"| D7
    P2_2_3 -->|"saved session"| E3

    D7 -->|"current session"| P2_2_4
    P2_2_4 -->|"rescheduled / status"| D7
    P2_2_4 -->|"pretest closed"| D18
    P2_2_4 -->|"saved session"| E3

    D7 -->|"class sessions"| P2_2_5
    D8 -->|"enrollment count"| P2_2_5
    D18 -->|"session test"| P2_2_5
    P2_2_5 -->|"deleted session"| D7
    P2_2_5 -->|"delete result"| E3

    E3 -->|"schedule request"| P2_2_6
    D7 -->|"upcoming sessions"| P2_2_6
    D6 -->|"class code, status"| P2_2_6
    P2_2_6 -->|"busy schedule"| E3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 2.2.1 Verify Class Ownership | Loads the tutor profile, takes the tutor-schedule and class row locks, and rejects a missing class, someone else's class, or a SUSPENDED/BANNED class | `src/app/api/tutor/classes/[classId]/sessions/route.ts:POST`, `.../sessions/[sessionId]/route.ts:PATCH/DELETE`; `src/lib/classLocks.ts:lockTutorSchedule/lockClassRow` |
| 2.2.2 Check Session Conflicts | Rejects past start times and any overlap with the tutor's SCHEDULED sessions in classes that are not CANCELLED/COMPLETED (suspended classes keep their slots) | `src/lib/classSessions.ts:hasSessionOverlap` |
| 2.2.3 Add Session | Requires a SCHEDULED class and a session topic from the class's topics, then creates the session | `POST /api/tutor/classes/[classId]/sessions` |
| 2.2.4 Update Session | Changes topic, time, duration or status; a COMPLETED session cannot be reopened or moved. Completing a session closes its pre-test (`pretestClosedAt`) | `PATCH /api/tutor/classes/[classId]/sessions/[sessionId]` |
| 2.2.5 Delete Session | Only a SCHEDULED session with no session test, and not the only session of a class with enrollment history | `DELETE /api/tutor/classes/[classId]/sessions/[sessionId]` |
| 2.2.6 Show Busy Schedule | Returns the tutor's SCHEDULED sessions from 4 hours ago onward so the forms can flag overlaps while typing | `GET /api/tutor/schedule` |

## Level 3 — 2.3 Enroll & Withdraw Learners

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext

    P2_3_1("2.3.1<br/>Lift Expired Suspensions"):::proc
    P2_3_2("2.3.2<br/>List Browsable &<br/>Enrolled Classes"):::proc
    P2_3_3("2.3.3<br/>Enroll Learner"):::proc
    P2_3_4("2.3.4<br/>Withdraw Learner"):::proc
    P2_3_5("2.3.5<br/>Sync Requests &<br/>Notify Tutor"):::proc
    P2_3_6("2.3.6<br/>List Tutor's Students"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D12[("D12 Topic Requests")]:::store
    D16[("D16 Topic Certifications")]:::store
    D22[("D22 Platform Settings")]:::store

    P2_3_2 -->|"lift request"| P2_3_1
    P2_3_3 -->|"lift request"| P2_3_1
    D6 -->|"expired suspensions"| P2_3_1
    P2_3_1 -->|"classes reinstated"| D6

    E2 -->|"browse filters, tab, page"| P2_3_2
    P2_3_2 -->|"class list, my classes"| E2
    D1 -->|"learner grade,<br/>tutor anonymous ID"| P2_3_2
    D5 -->|"subject names"| P2_3_2
    D6 -->|"classes, topics"| P2_3_2
    D7 -->|"sessions"| P2_3_2
    D8 -->|"learner's enrollments"| P2_3_2
    D12 -->|"open requests"| P2_3_2
    D16 -->|"tutor certified topics"| P2_3_2
    D22 -->|"real-name switch"| P2_3_2

    E2 -->|"enroll request"| P2_3_3
    D1 -->|"learner grade, picture,<br/>tutor status"| P2_3_3
    D22 -->|"picture rule"| P2_3_3
    D6 -->|"class status, capacity"| P2_3_3
    D7 -->|"class and enrolled sessions"| P2_3_3
    D8 -->|"enrollment count, own row"| P2_3_3
    P2_3_3 -->|"new / restored enrollment"| D8
    P2_3_3 -->|"enrollment result"| E2
    P2_3_3 -->|"enrolled learner"| P2_3_5

    E2 -->|"unenroll request"| P2_3_4
    D6 -->|"class status"| P2_3_4
    D8 -->|"own enrollment"| P2_3_4
    P2_3_4 -->|"withdrawnAt set"| D8
    P2_3_4 -->|"unenroll result"| E2
    P2_3_4 -->|"withdrawn learner"| P2_3_5

    D12 -->|"linked requests"| P2_3_5
    P2_3_5 -->|"ENROLLED / ACCEPTED,<br/>history"| D12
    P2_3_5 -->|"enrolled / left notice"| D3

    E3 -->|"roster filters"| P2_3_6
    D1 -->|"tutor profile,<br/>learner anonymous IDs"| P2_3_6
    D6 -->|"tutor's classes"| P2_3_6
    D8 -->|"enrollment history"| P2_3_6
    P2_3_6 -->|"student roster"| E3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 2.3.1 Lift Expired Suspensions | Sets SUSPENDED classes whose `suspendedUntil` has passed back to SCHEDULED. There is no timer; it runs lazily before learner reads and enrollments | `src/lib/moderation.ts:reinstateExpiredClasses` |
| 2.3.2 List Browsable & Enrolled Classes | "Browse": SCHEDULED, published classes of ACTIVE tutors with an upcoming session and none started, not already joined. "Mine": enrolled classes by tab (upcoming / completed / cancelled). Free text also matches subject names, and tutor names only when `showTutorRealNames` is on. Unfiltered browse is ranked by the learner's grade, past enrollments and open requests | `GET /api/classes`; `src/lib/classQueries.ts:browseClassesWhere/myClassesWhere/toLearnerClassDTO`, `src/lib/browseRanking.ts:rankBrowseClasses`, `src/lib/subjects.ts:resolveSubjectSlugs` |
| 2.3.3 Enroll Learner | Under class and learner row locks: checks picture rule, ACTIVE tutor, grade eligibility, class SCHEDULED and published, an upcoming session, not started, not full, not already enrolled, and no clash with the learner's other classes; creates the enrollment or clears `withdrawnAt` | `POST /api/classes/[classId]/enroll`; `src/lib/classSessions.ts:findLearnerSessionConflict`, `src/lib/classQueries.ts:hasClassStarted` |
| 2.3.4 Withdraw Learner | Only from a SCHEDULED class; soft-withdraws by setting `withdrawnAt` (history kept) | `DELETE /api/classes/[classId]/enroll` |
| 2.3.5 Sync Requests & Notify Tutor | Moves the learner's linked request ACCEPTED → ENROLLED on enroll and back on withdraw (with history row); notifies the tutor using the learner's `anonymousId` | `src/lib/updateTopicRequest.ts:updateTopicRequest`, `src/lib/notifications.ts:notify` |
| 2.3.6 List Tutor's Students | Groups all enrollments (including withdrawn) in the tutor's classes by learner, filterable by grade, section, subject, class, anonymous ID | `GET /api/tutor/students` |

## Level 3 — 2.4 Close Class & Issue Certificates

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E7["E7 Job Scheduler"]:::ext

    P2_4_1("2.4.1<br/>Close Class"):::proc
    P2_4_2("2.4.2<br/>Issue Certificates"):::proc
    P2_4_3("2.4.3<br/>Settle Requests &<br/>Notify Learners"):::proc
    P2_4_4("2.4.4<br/>Process Certificate Jobs"):::proc
    P2_4_5("2.4.5<br/>List & Download Certificates"):::proc
    P2_4_6("2.4.6<br/>Queue Delivery Retry"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D9[("D9 Completion Certificates")]:::store
    D12[("D12 Topic Requests")]:::store
    D18[("D18 Session Tests")]:::store

    E3 -->|"complete / cancel class"| P2_4_1
    D6 -->|"live class"| P2_4_1
    D7 -->|"session statuses"| P2_4_1
    P2_4_1 -->|"status, completedAt"| D6
    P2_4_1 -->|"open sessions closed"| D7
    P2_4_1 -->|"pretests closed"| D18
    P2_4_1 -->|"closed class"| E3
    P2_4_1 -->|"completed class"| P2_4_2
    P2_4_1 -->|"closed class"| P2_4_3

    D6 -->|"class, completedAt"| P2_4_2
    D7 -->|"session statuses"| P2_4_2
    D8 -->|"active enrollments"| P2_4_2
    D1 -->|"learner and tutor names"| P2_4_2
    D5 -->|"subject name"| P2_4_2
    P2_4_2 -->|"certificate snapshots"| D9
    P2_4_2 -->|"class job batch"| P2_4_4

    D12 -->|"linked requests"| P2_4_3
    D8 -->|"active enrollments"| P2_4_3
    P2_4_3 -->|"FULFILLED / OPEN, history"| D12
    P2_4_3 -->|"completed / cancelled notices"| D3

    E7 -->|"job trigger (bearer secret)"| P2_4_4
    D9 -->|"due certificates"| P2_4_4
    D1 -->|"learner email"| P2_4_4
    P2_4_4 -->|"lease, PDF, email status"| D9
    P2_4_4 -->|"certificate email + PDF"| E5
    P2_4_4 -->|"processed / sent counts"| E7

    E2 -->|"certificate filters,<br/>download request"| P2_4_5
    E4 -->|"certificate filters"| P2_4_5
    D9 -->|"certificates, PDF"| P2_4_5
    P2_4_5 -->|"my certificates, PDF"| E2
    P2_4_5 -->|"certificate list"| E4

    E4 -->|"delivery retry"| P2_4_6
    D9 -->|"failed delivery"| P2_4_6
    P2_4_6 -->|"reset to PENDING"| D9
    P2_4_6 -->|"retry result"| E4
    P2_4_6 -->|"job batch"| P2_4_4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 2.4.1 Close Class | Under the class lock: only a SCHEDULED class can be completed or cancelled (COMPLETED → COMPLETED is a no-op); completion needs one non-cancelled session. Closes pre-tests of still-scheduled sessions on completion, sets every SCHEDULED session to the new status, sets class status and `completedAt` | `PATCH /api/tutor/classes/[classId]` (`status`) |
| 2.4.2 Issue Certificates | In the same transaction: if the class is COMPLETED with a `completedAt`, at least one COMPLETED session and none SCHEDULED, creates one `KTW-…` certificate per active learner, snapshotting learner name, tutor name, subject name, class code (`skipDuplicates`). After the response, `after()` starts a job batch for that class | `src/lib/certificates/issuance.ts:issueClassCertificates`, `src/lib/certificates/background.ts:scheduleCertificateJobs` |
| 2.4.3 Settle Requests & Notify Learners | Linked ACCEPTED/ENROLLED requests become FULFILLED (complete) or OPEN and unlinked (cancel), each with a history row and a notice; every other active learner gets CLASS_COMPLETED / CLASS_CANCELLED | `PATCH /api/tutor/classes/[classId]`; `src/lib/updateTopicRequest.ts:updateTopicRequest`, `src/lib/notifications.ts:notify/notifyMany` |
| 2.4.4 Process Certificate Jobs | Takes up to 10 due rows (PENDING/FAILED under 5 attempts, or expired PROCESSING lease); claims each by compare-and-set lease; builds and stores the PDF once; emails it with the PDF attached; marks SENT, or FAILED with stage-only error and exponential back-off | `src/lib/certificates/jobs.ts:processCertificateJobs/processCertificate`, `src/lib/certificates/pdf.ts:generateCertificatePdf`, `src/lib/certificates/email.ts:certificateEmail`; `POST /api/internal/certificate-jobs`; `scripts/process-certificates.ts` |
| 2.4.5 List & Download Certificates | Learners see only their own certificates; admins see all, with attempts and last error. List never returns PDF bytes or emails; download returns the PDF to its learner or an admin, 409 while not yet generated | `GET /api/certificates`, `GET /api/certificates/[certificateId]/download`; `src/lib/certificates/access.ts:canReadCertificate/certificateListSelect` |
| 2.4.6 Queue Delivery Retry | Resets a FAILED certificate to PENDING with zero attempts and starts a background batch; anything else gets 409 | `POST /api/admin/completion-certificates/[certificateId]/retry` |

## Level 3 — 2.5 Moderate Classes & Appeals

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P2_5_1("2.5.1<br/>List Classes for Moderation"):::proc
    P2_5_2("2.5.2<br/>Change Class Status"):::proc
    P2_5_3("2.5.3<br/>Release Banned Class"):::proc
    P2_5_4("2.5.4<br/>File Class Appeal"):::proc
    P2_5_5("2.5.5<br/>Review Class Appeal"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D10[("D10 Class Appeals")]:::store
    D12[("D12 Topic Requests")]:::store
    D21[("D21 Audit Log")]:::store

    E4 -->|"search, filters, sort"| P2_5_1
    D6 -->|"classes, topics"| P2_5_1
    D7 -->|"session times"| P2_5_1
    D8 -->|"active enrollment counts"| P2_5_1
    D1 -->|"tutor names, anonymous IDs"| P2_5_1
    P2_5_1 -->|"class list"| E4

    E4 -->|"suspend, ban, reinstate,<br/>reason, duration"| P2_5_2
    D6 -->|"current status"| P2_5_2
    P2_5_2 -->|"status, reason, until"| D6
    P2_5_2 -->|"class status change"| D21
    P2_5_2 -->|"updated class"| E4
    P2_5_2 -->|"banned class"| P2_5_3

    D12 -->|"linked requests"| P2_5_3
    D8 -->|"active enrollments"| P2_5_3
    P2_5_3 -->|"requests reopened, history"| D12
    P2_5_3 -->|"class removed notices"| D3

    E3 -->|"appeal reason"| P2_5_4
    D1 -->|"tutor profile, admin IDs"| P2_5_4
    D6 -->|"class owner, status"| P2_5_4
    D10 -->|"pending appeal"| P2_5_4
    P2_5_4 -->|"new appeal"| D10
    P2_5_4 -->|"appeal alert to admins"| D3
    P2_5_4 -->|"filed appeal"| E3

    E4 -->|"status tab, decision, note"| P2_5_5
    D10 -->|"appeals"| P2_5_5
    D6 -->|"class code, status"| P2_5_5
    D1 -->|"tutor anonymous ID"| P2_5_5
    P2_5_5 -->|"decision"| D10
    P2_5_5 -->|"class reinstated"| D6
    P2_5_5 -->|"appeal decision entry"| D21
    P2_5_5 -->|"decision notice"| D3
    P2_5_5 -->|"appeals, reviewed appeal"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 2.5.1 List Classes for Moderation | Paged, sortable list of every class, searchable by code, topic, tutor real name or anonymous ID, with next session time and active enrollment count | `GET /api/admin/classes` |
| 2.5.2 Change Class Status | SCHEDULED → SUSPENDED (optional days, `suspendedUntil`), SCHEDULED/SUSPENDED → BANNED, SUSPENDED/BANNED → SCHEDULED; writes the class and a `CLASS_STATUS_CHANGE` audit row in one transaction | `PATCH /api/admin/classes/[classId]`; `src/lib/moderation.ts:computeExpiresAt` |
| 2.5.3 Release Banned Class | On BAN only: linked ACCEPTED/ENROLLED requests reopen and unlink (history + notice); other active learners get CLASS_CANCELLED. Enrollments themselves are left as they are | `PATCH /api/admin/classes/[classId]`; `src/lib/updateTopicRequest.ts:updateTopicRequest`, `src/lib/notifications.ts:notify/notifyMany` |
| 2.5.4 File Class Appeal | Owner only, class must be SUSPENDED or BANNED, one PENDING appeal per class; creates the appeal and notifies every ACTIVE `ADMIN` with the tutor's `anonymousId` | `POST /api/tutor/classes/[classId]/appeal` |
| 2.5.5 Review Class Appeal | Lists appeals by status tab; approve/reject a PENDING appeal, recording reviewer and time. Approval reinstates the class to SCHEDULED; writes an audit row and notifies the tutor | `GET /api/admin/class-appeals`, `PATCH /api/admin/class-appeals/[appealId]` |

## Level 3 — 2.6 File & Review Abuse Reports

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P2_6_1("2.6.1<br/>File Learner's Report"):::proc
    P2_6_2("2.6.2<br/>File Tutor's Report"):::proc
    P2_6_3("2.6.3<br/>Alert Administrators"):::proc
    P2_6_4("2.6.4<br/>List Own Reports"):::proc
    P2_6_5("2.6.5<br/>Review Report"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D6[("D6 Classes")]:::store
    D8[("D8 Enrollments")]:::store
    D11[("D11 Abuse Reports")]:::store
    D21[("D21 Audit Log")]:::store

    E2 -->|"tutor / class report"| P2_6_1
    D1 -->|"reported tutor"| P2_6_1
    D6 -->|"reported class"| P2_6_1
    D8 -->|"reporter's enrollments"| P2_6_1
    D11 -->|"open report check"| P2_6_1
    P2_6_1 -->|"report, violations"| D11
    P2_6_1 -->|"filed report"| E2
    P2_6_1 -->|"new report"| P2_6_3

    E3 -->|"learner report"| P2_6_2
    D1 -->|"reported learner"| P2_6_2
    D8 -->|"learner's enrollments"| P2_6_2
    D11 -->|"open report check"| P2_6_2
    P2_6_2 -->|"report, violations"| D11
    P2_6_2 -->|"filed report"| E3
    P2_6_2 -->|"new report"| P2_6_3

    D1 -->|"active admin IDs"| P2_6_3
    P2_6_3 -->|"new report alert"| D3

    E2 -->|"my reports request"| P2_6_4
    E3 -->|"my reports request"| P2_6_4
    D11 -->|"own reports"| P2_6_4
    D1 -->|"target anonymous ID"| P2_6_4
    D6 -->|"class code, subject"| P2_6_4
    P2_6_4 -->|"my reports"| E2
    P2_6_4 -->|"my reports"| E3

    E4 -->|"status tab, decision, note"| P2_6_5
    D11 -->|"reports, violations"| P2_6_5
    D1 -->|"reporter, target<br/>anonymous IDs"| P2_6_5
    D6 -->|"class code, status"| P2_6_5
    P2_6_5 -->|"RESOLVED / DISMISSED"| D11
    P2_6_5 -->|"report decision entry"| D21
    P2_6_5 -->|"report reviewed notice"| D3
    P2_6_5 -->|"report queue, decision"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 2.6.1 File Learner's Report | Learner reports a tutor or a class they have joined (any enrollment, withdrawn included); one PENDING report per target per reporter; violation types de-duplicated and stored as `ReportViolation` rows | `POST /api/learner/reports`; `src/lib/validations/report.ts:createReportSchema`, `src/lib/reportViolations.ts` (allowed violation lists) |
| 2.6.2 File Tutor's Report | Tutor reports a learner who joined one of the tutor's classes; one PENDING report per learner per reporter | `POST /api/tutor/reports`; `createLearnerReportSchema` |
| 2.6.3 Alert Administrators | Sends REPORT_NEW to every ACTIVE admin in the same transaction as the report | `src/lib/notifications.ts:notifyMany` (inside both POST handlers) |
| 2.6.4 List Own Reports | Reporter sees their own reports; the target appears only by `anonymousId` (or class code) and the reviewing admin is never returned | `GET /api/learner/reports`, `GET /api/tutor/reports` |
| 2.6.5 Review Report | Admin queue by status and target type; resolve or dismiss a PENDING report, recording reviewer and note; audit row and REPORT_REVIEWED notice linking to the reporter's own reports page | `GET /api/admin/abuse-reports`, `PATCH /api/admin/abuse-reports/[reportId]` |

## Notes

- **Locks and transactions.** Class writes serialize on `SELECT … FOR UPDATE` row locks (`src/lib/classLocks.ts`): the class row for enrollment, capacity, delete and status changes; the tutor-profile row for anything that books time. Enrollment also locks the learner's `users` row so two simultaneous enrollments by one learner cannot both pass the clash check. Enroll, withdraw, session writes, class create and delete use `ReadCommitted` with a 15 s timeout.
- **Completion is one transaction** (2.4.1 to 2.4.3 plus certificate rows in 2.4.2). Email is not: `scheduleCertificateJobs` runs after the response via `after()`, best-effort. Durable recovery is the scheduler endpoint (E7, bearer `CERTIFICATE_JOB_SECRET`) or the `scripts/process-certificates.ts` worker. Jobs run in pairs, at most 10 per call, 5 attempts, back-off `min(60, 2^attempts)` minutes, 5-minute lease.
- **Expired suspensions** have no timer: `reinstateExpiredClasses` runs on `GET /api/classes` and enroll only. Tutor and admin views can show SUSPENDED past `suspendedUntil` until a learner path runs.
- **Privacy.** Learner-facing class DTOs strip tutor real name and section unless `showTutorRealNames` is on (`classQueries.ts:toLearnerClassDTO`). Rosters, notifications and report lists use `anonymousId` only. Exception: certificate rows and PDFs snapshot the real learner and tutor names, and `certificateListSelect` returns `tutorName` to the learner (`src/lib/certificates/access.ts:7`, `issuance.ts:24-25`).
- **Admin alert inconsistency.** Learner reports (`learner/reports/route.ts:179`) and class appeals (`tutor/classes/[classId]/appeal/route.ts:76`) notify only role `ADMIN`; tutor reports (`tutor/reports/route.ts:116`) notify `ADMIN` and `SUPER_ADMIN`.
- **Class delete cascades in the database**, not in code: `ClassTopic`, `ClassSession`, `ClassAppeal`, `ClassRecommendation`, `ClassEnrollment` and `Report` rows are `onDelete: Cascade` on `TutorClass` (`prisma/schema.prisma:221,236,249,330,532,557`). The route only allows delete with zero enrollments, so enrollments and class reports never exist at that point; appeals (on a suspended/banned class) and admin recommendations can.
- **Session-test side effects.** Completing a session (2.2.4) or a class (2.4.1) sets `pretestClosedAt`; deleting a session or class is refused (409) once a session test exists.
- Notifications fan out with `notify`/`notifyMany` inside the same transaction as the change they report.
- Deleting a class also removes its `ClassRecommendation` (D13) and `ClassAppeal` rows through database cascades (`onDelete: Cascade`). The diagrams draw only writes the application code makes, so the cascade is noted here, not drawn (module 1 does the same for account deletion).
