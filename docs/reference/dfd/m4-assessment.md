# DFD — Module 4: Assess Tutors & Learners

Process 4.0 covers two separate kinds of assessment that share the question bank (D14) and the
grading rule in `src/lib/gradeAttempt.ts`:

- **Tutor qualification.** Administrators author, version and approve bank questions. A tutor takes a
  qualifying quiz on a topic, drawn only from approved `BANK` questions. The result feeds the tutor's
  topic certification, which can be granted automatically on a pass or by an administrator.
  Tutors can also ask administrators to add questions for a topic.
- **Learner diagnostics.** A tutor builds a pre/post test for one class session from bank questions and
  their own questions, then publishes it and opens and closes its windows. Enrolled learners take the
  PRE and POST attempts, and tutors, learners and administrators see the results.

Routes (35): `admin/assessment-questions*`, `admin/assessment-attempts*`, `admin/assessment-configs`,
`admin/certifications` and `admin/certifications/[id]` (not `migrate-catalog`, which belongs to 7.0),
`admin/question-requests*`, `admin/session-tests*`, `tutor/assessments*`, `tutor/topic-certifications`,
`tutor/question-bank`, `tutor/questions*`, `tutor/question-requests`,
`tutor/classes/[classId]/sessions/[sessionId]/test*`, `tutor/classes/[classId]/test-results`,
`learner/classes/[classId]/session-tests`, `learner/classes/[classId]/sessions/[sessionId]/test/[kind]/start`,
`learner/session-test-attempts*`, `learner/progress`.

Balancing contract from Level 1: externals E2, E3, E4; stores D1 (read), D3 (write), D5, D6, D7, D8
(read), D14, D15, D16, D17, D18, D19, D22 (read and write), D21 (write).

## Level 2 — 4.0 Assess Tutors & Learners

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P4_1("4.1<br/>Maintain Question Bank"):::proc
    P4_2("4.2<br/>Take Qualifying Quiz"):::proc
    P4_3("4.3<br/>Certify Tutor for Topic"):::proc
    P4_4("4.4<br/>Handle Question Requests"):::proc
    P4_5("4.5<br/>Build & Run Session Tests"):::proc
    P4_6("4.6<br/>Take Pre/Post Test"):::proc
    P4_7("4.7<br/>Report Test Results<br/>& Progress"):::proc
    P4_8("4.8<br/>Configure Assessments"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D17[("D17 Question Requests")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    %% 4.1 Maintain Question Bank
    E4 -->|"questions, versions,<br/>qualification reviews"| P4_1
    P4_1 -->|"bank list, coverage"| E4
    D1 -->|"admin status"| P4_1
    D5 -->|"active topics"| P4_1
    D14 -->|"questions and options"| P4_1
    P4_1 -->|"new, edited, versioned,<br/>approved questions"| D14
    D15 -->|"quiz usage counts"| P4_1
    D17 -->|"open request counts"| P4_1
    D18 -->|"test links"| P4_1
    D19 -->|"test usage counts"| P4_1
    D22 -->|"quiz settings"| P4_1
    P4_1 -->|"question audit entries"| D21

    %% 4.2 Take Qualifying Quiz
    E3 -->|"topic, quiz answers"| P4_2
    P4_2 -->|"quiz questions, score"| E3
    D1 -->|"tutor profile"| P4_2
    D5 -->|"valid topics"| P4_2
    D14 -->|"approved bank questions"| P4_2
    P4_2 -->|"question locks"| D14
    D15 -->|"attempts"| P4_2
    P4_2 -->|"started and graded attempts"| D15
    D16 -->|"certification status"| P4_2
    D22 -->|"quiz settings"| P4_2
    P4_2 -->|"graded attempt outcome"| P4_3

    %% 4.3 Certify Tutor for Topic
    E3 -->|"certification request"| P4_3
    P4_3 -->|"certifications, classes using them"| E3
    E4 -->|"certification decision"| P4_3
    P4_3 -->|"certification queue"| E4
    D1 -->|"tutor records"| P4_3
    D5 -->|"active topics"| P4_3
    D6 -->|"tutor's classes"| P4_3
    D14 -->|"question eligibility"| P4_3
    D15 -->|"passing attempts"| P4_3
    D16 -->|"certifications"| P4_3
    P4_3 -->|"pending, certified,<br/>rejected certifications"| D16
    D22 -->|"auto-certify switch"| P4_3
    P4_3 -->|"decision notice"| D3
    P4_3 -->|"certification audit entries"| D21

    %% 4.4 Handle Question Requests
    E3 -->|"question request"| P4_4
    P4_4 -->|"own requests"| E3
    E4 -->|"resolve or dismiss"| P4_4
    P4_4 -->|"request queue"| E4
    D1 -->|"tutor and admin records"| P4_4
    D5 -->|"valid topics"| P4_4
    D17 -->|"requests"| P4_4
    P4_4 -->|"open and resolved requests"| D17
    P4_4 -->|"new request and outcome notices"| D3
    P4_4 -->|"resolution audit entries"| D21

    %% 4.5 Build & Run Session Tests
    E3 -->|"own questions, test draft,<br/>question set, window status"| P4_5
    P4_5 -->|"bank questions, own questions,<br/>session test"| E3
    D1 -->|"tutor profile"| P4_5
    D6 -->|"owned class"| P4_5
    D7 -->|"session"| P4_5
    D8 -->|"enrolled learners"| P4_5
    D14 -->|"bank and own questions"| P4_5
    P4_5 -->|"own questions, question locks"| D14
    D16 -->|"certified topics"| P4_5
    D18 -->|"session test"| P4_5
    P4_5 -->|"test drafts, questions, status"| D18
    D19 -->|"attempt counts"| P4_5
    D22 -->|"test and certification switches"| P4_5
    P4_5 -->|"test-open notices"| D3
    P4_5 -->|"owned class and test"| P4_7

    %% 4.6 Take Pre/Post Test
    E2 -->|"start request, answers"| P4_6
    P4_6 -->|"session tests, questions, score"| E2
    D1 -->|"class tutor"| P4_6
    D6 -->|"class status"| P4_6
    D7 -->|"session status"| P4_6
    D8 -->|"enrollment"| P4_6
    D14 -->|"question options"| P4_6
    D18 -->|"published test"| P4_6
    D19 -->|"own attempts"| P4_6
    P4_6 -->|"started and submitted attempts"| D19
    D22 -->|"session test switch"| P4_6
    P4_6 -->|"pre-test taken notice"| D3

    %% 4.7 Report Test Results & Progress
    E2 -->|"progress request"| P4_7
    P4_7 -->|"own pre/post progress"| E2
    E3 -->|"results request"| P4_7
    P4_7 -->|"session and class results"| E3
    E4 -->|"filters, test or attempt id"| P4_7
    P4_7 -->|"test results, quiz attempts"| E4
    D1 -->|"anonymous IDs"| P4_7
    D6 -->|"classes"| P4_7
    D7 -->|"sessions"| P4_7
    D8 -->|"enrollments"| P4_7
    D14 -->|"question prompts and options"| P4_7
    D15 -->|"qualifying attempts"| P4_7
    D18 -->|"session tests"| P4_7
    D19 -->|"submitted attempts"| P4_7

    %% 4.8 Configure Assessments
    E4 -->|"quiz settings"| P4_8
    P4_8 -->|"current quiz settings"| E4
    D22 -->|"quiz settings"| P4_8
    P4_8 -->|"updated quiz settings"| D22
    P4_8 -->|"config audit entry"| D21
```

| Process | What it does | Routes |
|---|---|---|
| 4.1 Maintain Question Bank | Admin authoring of `BANK` questions: list, create, edit, retire, delete, create a corrected version, approve or revoke qualification review, bulk administrative approval, and per-topic coverage | `GET, POST /api/admin/assessment-questions`; `GET, PATCH, DELETE /api/admin/assessment-questions/[questionId]`; `POST /api/admin/assessment-questions/[questionId]/versions`; `POST /api/admin/assessment-questions/[questionId]/review`; `POST /api/admin/assessment-questions/approve-bank`; `GET /api/admin/assessment-questions/coverage` |
| 4.2 Take Qualifying Quiz | Tutor starts or resumes a quiz on one topic, gets questions drawn from the approved bank, submits answers, and sees the graded result | `GET, POST /api/tutor/assessments`; `GET /api/tutor/assessments/[attemptId]`; `POST /api/tutor/assessments/[attemptId]/submit` |
| 4.3 Certify Tutor for Topic | Tutor requests certification. A graded quiz sets it to CERTIFIED (if auto-certify is on), PENDING or REJECTED. An admin reviews the PENDING queue | `GET, POST /api/tutor/topic-certifications`; `POST /api/tutor/assessments/[attemptId]/submit` (certification step); `GET /api/admin/certifications`; `PATCH /api/admin/certifications/[certificationId]` |
| 4.4 Handle Question Requests | Tutor asks for more questions on a topic. Admins are notified, then resolve or dismiss the request | `GET, POST /api/tutor/question-requests`; `GET /api/admin/question-requests`; `PATCH /api/admin/question-requests/[requestId]` |
| 4.5 Build & Run Session Tests | Tutor writes own questions, browses the bank, drafts a session's test, sets its question list, then publishes it, closes the pre-test, opens the post-test, and closes the test | `GET /api/tutor/question-bank`; `GET, POST /api/tutor/questions`; `PATCH, DELETE /api/tutor/questions/[questionId]`; `GET, POST, PATCH, DELETE /api/tutor/classes/[classId]/sessions/[sessionId]/test`; `PUT tutor/classes/[classId]/sessions/[sessionId]/test/questions`; `PATCH tutor/classes/[classId]/sessions/[sessionId]/test/status` |
| 4.6 Take Pre/Post Test | Enrolled learner lists the class's tests, starts or resumes a PRE/POST attempt, reads it, and submits it for grading | `GET /api/learner/classes/[classId]/session-tests`; `POST /api/learner/classes/[classId]/sessions/[sessionId]/test/[kind]/start`; `GET /api/learner/session-test-attempts/[attemptId]`; `POST /api/learner/session-test-attempts/[attemptId]/submit` |
| 4.7 Report Test Results & Progress | Pre vs post results per test, per class and per learner. Learner sees own progress. Admin lists all session tests and qualifying attempts | `GET /api/tutor/classes/[classId]/sessions/[sessionId]/test/results`; `GET tutor/classes/[classId]/sessions/[sessionId]/test/attempts/[attemptId]`; `GET /api/tutor/classes/[classId]/test-results`; `GET /api/learner/progress`; `GET /api/admin/session-tests`; `GET /api/admin/session-tests/[testId]/results`; `GET /api/admin/session-tests/[testId]/attempts/[attemptId]`; `GET /api/admin/assessment-attempts`; `GET /api/admin/assessment-attempts/[attemptId]` |
| 4.8 Configure Assessments | Admin reads and updates the global quiz settings: question count, pass %, minimum bank size, time limit | `GET, PATCH /api/admin/assessment-configs` |

## Level 3 — 4.1 Maintain Question Bank

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P4_1_1("4.1.1<br/>List & Inspect<br/>Bank Questions"):::proc
    P4_1_2("4.1.2<br/>Author Bank Question"):::proc
    P4_1_3("4.1.3<br/>Edit, Retire or<br/>Delete Question"):::proc
    P4_1_4("4.1.4<br/>Create Corrected Version"):::proc
    P4_1_5("4.1.5<br/>Approve Questions<br/>for Qualification"):::proc
    P4_1_6("4.1.6<br/>Report Bank Coverage"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D17[("D17 Question Requests")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    E4 -->|"filters, question id"| P4_1_1
    P4_1_1 -->|"questions, in-use flags"| E4
    D14 -->|"bank questions"| P4_1_1
    D15 -->|"quiz item counts"| P4_1_1
    D18 -->|"test links and status"| P4_1_1
    D19 -->|"test item counts"| P4_1_1

    E4 -->|"prompt, options,<br/>explanation, demo flag"| P4_1_2
    P4_1_2 -->|"created question"| E4
    D5 -->|"active topics"| P4_1_2
    P4_1_2 -->|"new unreviewed question"| D14
    P4_1_2 -->|"question created entry"| D21

    E4 -->|"edits, active flag, delete"| P4_1_3
    P4_1_3 -->|"updated question"| E4
    D14 -->|"current question"| P4_1_3
    D15 -->|"quiz item counts"| P4_1_3
    D18 -->|"test links and status"| P4_1_3
    D19 -->|"test item counts"| P4_1_3
    P4_1_3 -->|"edited, retired,<br/>deleted question"| D14
    P4_1_3 -->|"update, retire,<br/>delete entry"| D21

    E4 -->|"corrected content, reason"| P4_1_4
    P4_1_4 -->|"new version"| E4
    D5 -->|"active topics"| P4_1_4
    D14 -->|"original version"| P4_1_4
    P4_1_4 -->|"new version,<br/>original retired"| D14
    P4_1_4 -->|"version created entry"| D21

    E4 -->|"review or revoke,<br/>bulk approval reason"| P4_1_5
    P4_1_5 -->|"review result, approval summary"| E4
    D1 -->|"active admin check"| P4_1_5
    D5 -->|"catalog topics"| P4_1_5
    D14 -->|"questions and options"| P4_1_5
    P4_1_5 -->|"review fields, locks"| D14
    P4_1_5 -->|"approval and revoke entries"| D21

    E4 -->|"coverage request"| P4_1_6
    P4_1_6 -->|"per-topic readiness"| E4
    D5 -->|"catalog topics"| P4_1_6
    D14 -->|"approved question counts"| P4_1_6
    D17 -->|"open request counts"| P4_1_6
    D22 -->|"quiz settings"| P4_1_6
```

| Process | What it does | Code |
|---|---|---|
| 4.1.1 List & Inspect Bank Questions | Pages and filters `origin: "BANK"` questions (tutor questions are never listed). Flags each as in use, deletable, or superseded, using counts of quiz items (D15), test items (D19) and test links (D18) | `GET admin/assessment-questions`, `GET admin/assessment-questions/[questionId]` (`loadQuestion`); `questionLocks.ts:isQuestionContentLocked` |
| 4.1.2 Author Bank Question | Checks the topic against the catalog, then creates the question and its options as `UNREVIEWED` (or `DEMO`), with an audit entry | `POST admin/assessment-questions` |
| 4.1.3 Edit, Retire or Delete Question | Row-locks the question. Content edits are refused once it is in use. Toggling `active` is always allowed, except reactivating a superseded version. Delete only if it has no history. Writes an audit entry | `PATCH, DELETE admin/assessment-questions/[questionId]`; `questionLocks.ts:lockQuestionRows` |
| 4.1.4 Create Corrected Version | Creates version n+1 linked by `previousVersionId` and retires the original, in one transaction. A demo prompt must be replaced before it can be reviewed | `POST admin/assessment-questions/[questionId]/versions` |
| 4.1.5 Approve Questions for Qualification | Per question: records a qualified review (competency, reviewer credentials, evidence) or revokes one. In bulk: approves every active latest `BANK` question that passes the structure checks, as `ADMIN_APPROVAL`, with a dry-run option | `POST admin/assessment-questions/[questionId]/review`; `POST admin/assessment-questions/approve-bank` → `administrativeQuestionApproval.ts:approveBankForAssessments` |
| 4.1.6 Report Bank Coverage | For each catalog topic: number of qualification-eligible questions, the global config, readiness (`>= minBankSize`), and open question requests | `GET admin/assessment-questions/coverage`; `qualificationBank.ts:qualificationQuestionWhere`, `settings.ts:getAssessmentConfig` |

## Level 3 — 4.2 Take Qualifying Quiz

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext

    P4_2_1("4.2.1<br/>List Own Attempts"):::proc
    P4_2_2("4.2.2<br/>Check Quiz Readiness"):::proc
    P4_2_3("4.2.3<br/>Draw Questions &<br/>Open Attempt"):::proc
    P4_2_4("4.2.4<br/>Grade & Submit Attempt"):::proc
    P4_3("4.3<br/>Certify Tutor for Topic"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D22[("D22 Platform Settings")]:::store

    E3 -->|"attempt list or id"| P4_2_1
    P4_2_1 -->|"attempts, graded review"| E3
    D1 -->|"tutor profile"| P4_2_1
    D15 -->|"own attempts"| P4_2_1
    D14 -->|"questions and options"| P4_2_1

    E3 -->|"subject, topic"| P4_2_2
    P4_2_2 -->|"resumed attempt or refusal"| E3
    D1 -->|"tutor profile"| P4_2_2
    D5 -->|"valid topics"| P4_2_2
    D15 -->|"in-progress attempt"| P4_2_2
    D16 -->|"certification status"| P4_2_2
    D22 -->|"quiz settings"| P4_2_2
    D14 -->|"approved bank count"| P4_2_2
    P4_2_2 -->|"topic, question count,<br/>pass %, time limit"| P4_2_3

    D14 -->|"approved question pool"| P4_2_3
    D15 -->|"last attempt items,<br/>attempt number"| P4_2_3
    P4_2_3 -->|"question locks"| D14
    P4_2_3 -->|"new attempt and items"| D15
    P4_2_3 -->|"quiz questions"| E3

    E3 -->|"answers"| P4_2_4
    P4_2_4 -->|"score, pass or fail"| E3
    D1 -->|"tutor profile lock"| P4_2_4
    D15 -->|"attempt and items"| P4_2_4
    D14 -->|"options, qualification status"| P4_2_4
    P4_2_4 -->|"graded attempt and items"| D15
    P4_2_4 -->|"graded attempt outcome"| P4_3
```

| Process | What it does | Code |
|---|---|---|
| 4.2.1 List Own Attempts | Lists the tutor's attempts, newest first, and returns one attempt. An in-progress attempt shows questions only. A submitted one shows the graded review without the answer key (`revealAnswers: false`) | `GET tutor/assessments`, `GET tutor/assessments/[attemptId]`; `assessmentSerialize.ts:serializeAttempt` |
| 4.2.2 Check Quiz Readiness | Validates the topic against the catalog. Resumes an existing `IN_PROGRESS` attempt. Refuses if the tutor is already CERTIFIED for the topic, or if the approved bank has fewer than `minBankSize` questions (`BANK_NOT_READY`) | `POST tutor/assessments`; `settings.ts:getAssessmentConfig`, `qualificationBank.ts:qualificationQuestionWhere` |
| 4.2.3 Draw Questions & Open Attempt | Draws `min(questionCount, pool)` approved `BANK` questions at random, putting questions from the tutor's last attempt at the end of the line. Locks those questions (`lockedAt`), rechecks the bank, then creates the attempt with a snapshot of pass % and time limit | `POST tutor/assessments` (transaction); `assessmentPicker.ts:pickQuestionIds`, `questionLocks.ts:lockActiveQuestions` |
| 4.2.4 Grade & Submit Attempt | Grades the answers (unanswered counts as wrong) and rechecks that every served question is still qualification-eligible. Claims the attempt with a conditional update (`status: IN_PROGRESS`) and stores PASSED/FAILED and the per-item results. Passes the outcome to 4.3 in the same transaction | `POST tutor/assessments/[attemptId]/submit`; `gradeAttempt.ts:gradeAttempt`, `qualificationBank.ts:isQualificationAttemptEligible`, `assessmentSubmission.ts:assertSubmissionClaim` |

## Level 3 — 4.3 Certify Tutor for Topic

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P4_2("4.2<br/>Take Qualifying Quiz"):::proc
    P4_3_1("4.3.1<br/>List Own Certifications"):::proc
    P4_3_2("4.3.2<br/>Request Certification"):::proc
    P4_3_3("4.3.3<br/>Record Quiz Outcome"):::proc
    P4_3_4("4.3.4<br/>List Certification Queue"):::proc
    P4_3_5("4.3.5<br/>Review Certification"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    E3 -->|"list request"| P4_3_1
    P4_3_1 -->|"certifications,<br/>classes using each"| E3
    D1 -->|"tutor profile"| P4_3_1
    D16 -->|"own certifications"| P4_3_1
    D6 -->|"own classes and topics"| P4_3_1

    E3 -->|"subject, topic"| P4_3_2
    P4_3_2 -->|"pending certification"| E3
    D1 -->|"tutor profile lock"| P4_3_2
    D5 -->|"valid topics"| P4_3_2
    D16 -->|"existing certification"| P4_3_2
    P4_3_2 -->|"pending certification"| D16

    P4_2 -->|"graded attempt outcome"| P4_3_3
    D22 -->|"auto-certify switch"| P4_3_3
    D16 -->|"existing certification"| P4_3_3
    P4_3_3 -->|"certified, pending<br/>or rejected"| D16

    E4 -->|"status tab, filters"| P4_3_4
    P4_3_4 -->|"certification queue"| E4
    D16 -->|"certifications"| P4_3_4
    D1 -->|"tutor identity"| P4_3_4

    E4 -->|"decision, method,<br/>note, evidence"| P4_3_5
    P4_3_5 -->|"reviewed certification"| E4
    D1 -->|"tutor profile lock"| P4_3_5
    D16 -->|"pending certification"| P4_3_5
    D5 -->|"active topic check"| P4_3_5
    D15 -->|"passing attempts"| P4_3_5
    D14 -->|"question eligibility"| P4_3_5
    P4_3_5 -->|"certified or rejected"| D16
    P4_3_5 -->|"certification entry"| D21
    P4_3_5 -->|"decision notice"| D3
```

| Process | What it does | Code |
|---|---|---|
| 4.3.1 List Own Certifications | Returns the tutor's certifications, each with the tutor's own classes that cover the topic | `GET tutor/topic-certifications` |
| 4.3.2 Request Certification | Validates the topic and locks the tutor profile. A CERTIFIED row is returned unchanged. Otherwise the row is upserted to PENDING and its approval fields are cleared | `POST tutor/topic-certifications`; `classLocks.ts:lockTutorProfile` |
| 4.3.3 Record Quiz Outcome | Runs only for a qualification-eligible attempt, and never downgrades an existing CERTIFIED row. Pass with `autoCertifyOnAssessmentPass` on: CERTIFIED (`approvalMethod: ASSESSMENT`). Pass with it off: PENDING with a note. Fail: REJECTED, "You may retake" | `POST tutor/assessments/[attemptId]/submit` (certification step), `settings.ts:getSetting` |
| 4.3.4 List Certification Queue | Pages certifications by status tab (PENDING by default), subject and search, sorted by request, review or certified date. Includes the tutor's anonymousId, name and email; this view is for admins only | `GET admin/certifications` |
| 4.3.5 Review Certification | Locks the tutor and rechecks that the row is still PENDING. CERTIFIED needs an active catalog topic. Method `ASSESSMENT` also needs a submitted passing attempt whose questions are all still qualification-eligible. Method `MANUAL` needs written evidence. Writes an audit entry and notifies the tutor | `PATCH admin/certifications/[certificationId]`; `certificationApproval.ts:findPassingQualification`, `qualificationBank.ts:isQualificationAttemptEligible`, `notifications.ts:notify` |

## Level 3 — 4.4 Handle Question Requests

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P4_4_1("4.4.1<br/>List Own Requests"):::proc
    P4_4_2("4.4.2<br/>File Question Request"):::proc
    P4_4_3("4.4.3<br/>List Request Queue"):::proc
    P4_4_4("4.4.4<br/>Resolve or Dismiss Request"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D17[("D17 Question Requests")]:::store
    D21[("D21 Audit Log")]:::store

    E3 -->|"list request"| P4_4_1
    P4_4_1 -->|"own requests"| E3
    D1 -->|"tutor profile"| P4_4_1
    D17 -->|"own requests"| P4_4_1

    E3 -->|"subject, topic, note"| P4_4_2
    P4_4_2 -->|"open request"| E3
    D1 -->|"tutor anonymous ID,<br/>active admins"| P4_4_2
    D5 -->|"valid topics"| P4_4_2
    D17 -->|"existing request"| P4_4_2
    P4_4_2 -->|"open request"| D17
    P4_4_2 -->|"new request notice<br/>to each admin"| D3

    E4 -->|"status tab, filters"| P4_4_3
    P4_4_3 -->|"request queue"| E4
    D17 -->|"requests"| P4_4_3
    D1 -->|"tutor anonymous IDs"| P4_4_3

    E4 -->|"resolved or dismissed, note"| P4_4_4
    P4_4_4 -->|"closed request"| E4
    D17 -->|"open request"| P4_4_4
    D1 -->|"tutor user"| P4_4_4
    P4_4_4 -->|"resolved request"| D17
    P4_4_4 -->|"resolution entry"| D21
    P4_4_4 -->|"outcome notice"| D3
```

| Process | What it does | Code |
|---|---|---|
| 4.4.1 List Own Requests | The tutor's own question requests, newest first | `GET tutor/question-requests` |
| 4.4.2 File Question Request | Validates the topic. If a request for the topic is already OPEN, returns it (200). Otherwise upserts it to OPEN and notifies every active `ADMIN`; the notice names the tutor by anonymousId only | `POST tutor/question-requests`; `notifications.ts:notifyMany` |
| 4.4.3 List Request Queue | Pages requests by status (OPEN by default), subject, and topic or anonymousId search | `GET admin/question-requests` |
| 4.4.4 Resolve or Dismiss Request | Only an OPEN request. Sets RESOLVED/DISMISSED, the resolver and a note, writes an audit entry, and notifies the tutor | `PATCH admin/question-requests/[requestId]`; `notifications.ts:notify` |

## Level 3 — 4.5 Build & Run Session Tests

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext

    P4_5_1("4.5.1<br/>Verify Class &<br/>Session Ownership"):::proc
    P4_5_2("4.5.2<br/>Maintain Own Questions"):::proc
    P4_5_3("4.5.3<br/>Browse Question Bank"):::proc
    P4_5_4("4.5.4<br/>Draft Session Test"):::proc
    P4_5_5("4.5.5<br/>Set Test Questions"):::proc
    P4_5_6("4.5.6<br/>Change Test Window"):::proc
    P4_7("4.7<br/>Report Test Results<br/>& Progress"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D14[("D14 Question Bank")]:::store
    D16[("D16 Topic Certifications")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D22[("D22 Platform Settings")]:::store

    E3 -->|"class and session ids"| P4_5_1
    D1 -->|"tutor profile"| P4_5_1
    D6 -->|"class owner, status, topics"| P4_5_1
    D7 -->|"session"| P4_5_1
    D18 -->|"test and question set"| P4_5_1
    D19 -->|"attempt count"| P4_5_1
    D14 -->|"linked question topics"| P4_5_1
    D16 -->|"certified topics"| P4_5_1
    D22 -->|"certification switch"| P4_5_1
    P4_5_1 -->|"owned class"| P4_5_2
    P4_5_1 -->|"owned session and test"| P4_5_4
    P4_5_1 -->|"owned session and test"| P4_5_5
    P4_5_1 -->|"owned session and test"| P4_5_6
    P4_5_1 -->|"owned class and test"| P4_7

    E3 -->|"prompt, options, topic"| P4_5_2
    P4_5_2 -->|"own questions"| E3
    D1 -->|"tutor profile"| P4_5_2
    D14 -->|"own questions"| P4_5_2
    D18 -->|"test links and status"| P4_5_2
    D19 -->|"answered item counts"| P4_5_2
    P4_5_2 -->|"new, edited,<br/>deleted questions"| D14
    P4_5_2 -->|"detached draft links"| D18

    E3 -->|"subject, topic, search"| P4_5_3
    P4_5_3 -->|"bank questions"| E3
    D22 -->|"certification switch"| P4_5_3
    D16 -->|"certified topics"| P4_5_3
    D14 -->|"active bank questions"| P4_5_3

    E3 -->|"title, instructions,<br/>time limit, delete"| P4_5_4
    P4_5_4 -->|"session test"| E3
    D22 -->|"session test switch"| P4_5_4
    D18 -->|"current test"| P4_5_4
    P4_5_4 -->|"created, edited,<br/>deleted draft"| D18

    E3 -->|"ordered question ids"| P4_5_5
    P4_5_5 -->|"test with questions"| E3
    D22 -->|"certification switch"| P4_5_5
    D16 -->|"certified topics"| P4_5_5
    D14 -->|"allowed questions"| P4_5_5
    D18 -->|"draft test"| P4_5_5
    P4_5_5 -->|"replaced question set"| D18

    E3 -->|"publish, close pre,<br/>open post, close"| P4_5_6
    P4_5_6 -->|"updated test"| E3
    D22 -->|"session test switch"| P4_5_6
    D18 -->|"test status"| P4_5_6
    D14 -->|"active question check"| P4_5_6
    D8 -->|"enrolled learners"| P4_5_6
    P4_5_6 -->|"status and window times"| D18
    P4_5_6 -->|"question locks"| D14
    P4_5_6 -->|"pre/post-test open notices"| D3
```

| Process | What it does | Code |
|---|---|---|
| 4.5.1 Verify Class & Session Ownership | Resolves the tutor profile and checks the tutor owns the class, which must not be SUSPENDED or BANNED, and that the session belongs to it. Loads the session's test with its questions and attempt count. If `requireCertificationForClassCreation` is on, refuses access (403) when the test holds bank questions from a topic the tutor is not certified in | `sessionTestAccess.ts:loadOwnedClass`, `loadOwnedSession`; `teachingBankAccess.ts:certifiedBankTopics` |
| 4.5.2 Maintain Own Questions | Lists the tutor's `origin: "TUTOR"` questions and creates one for a topic of the owned class. Edit and delete are only allowed while the question is not on a published test and has not been answered. Delete first detaches draft test links | `GET, POST tutor/questions`; `PATCH, DELETE tutor/questions/[questionId]`; `questionLocks.ts:isQuestionContentLocked` |
| 4.5.3 Browse Question Bank | Pages active `BANK` questions, with options and answer key, for test building. When certification is required, only topics the tutor is certified in are returned | `GET tutor/question-bank`; `teachingBankAccess.ts:certifiedBankWhere` |
| 4.5.4 Draft Session Test | Shows the session's test, creates one (one per session, only if `sessionTestsEnabled`), edits title, instructions and time limit while DRAFT, and deletes a DRAFT with no attempts | `GET, POST, PATCH, DELETE tutor/classes/[classId]/sessions/[sessionId]/test` |
| 4.5.5 Set Test Questions | Replaces the ordered question list while the test is DRAFT and unattempted. Each id must be an active bank question of the class subject (in a certified topic if required) or one of the tutor's own questions | `PUT tutor/classes/[classId]/sessions/[sessionId]/test/questions`; `questionLocks.ts:lockSessionTestRow`, `lockQuestionRows` |
| 4.5.6 Change Test Window | PUBLISHED: needs at least one question; locks the questions and notifies enrolled learners if the session is still SCHEDULED. PRETEST_CLOSED: sets `pretestClosedAt`. POSTTEST_OPEN: sets `posttestOpenedAt` and notifies enrolled learners. CLOSED: only after the post-test has opened, or when the session is cancelled | `PATCH tutor/classes/[classId]/sessions/[sessionId]/test/status`; `questionLocks.ts:lockActiveQuestions`, `notifications.ts:notifyMany` |

## Level 3 — 4.6 Take Pre/Post Test

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext

    P4_6_1("4.6.1<br/>List Class Session Tests"):::proc
    P4_6_2("4.6.2<br/>Check Enrollment<br/>& Test Window"):::proc
    P4_6_3("4.6.3<br/>Start or Resume Attempt"):::proc
    P4_6_4("4.6.4<br/>Show Own Attempt"):::proc
    P4_6_5("4.6.5<br/>Grade & Submit Attempt"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D14[("D14 Question Bank")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D22[("D22 Platform Settings")]:::store

    E2 -->|"class id"| P4_6_1
    P4_6_1 -->|"sessions with test status,<br/>own PRE/POST scores"| E2
    D8 -->|"enrollment"| P4_6_1
    D7 -->|"sessions"| P4_6_1
    D18 -->|"non-draft tests"| P4_6_1
    D19 -->|"own attempts"| P4_6_1

    D22 -->|"session test switch"| P4_6_2
    D6 -->|"class status"| P4_6_2
    D8 -->|"active enrollment"| P4_6_2
    D7 -->|"session status"| P4_6_2
    D18 -->|"test status, close times"| P4_6_2
    P4_6_2 -->|"access granted"| P4_6_3
    P4_6_2 -->|"access granted"| P4_6_4
    P4_6_2 -->|"access granted"| P4_6_5

    E2 -->|"session, PRE or POST"| P4_6_3
    P4_6_3 -->|"questions without answers"| E2
    D18 -->|"published test questions"| P4_6_3
    D19 -->|"existing attempt"| P4_6_3
    D14 -->|"question options"| P4_6_3
    P4_6_3 -->|"new attempt and items"| D19

    E2 -->|"attempt id"| P4_6_4
    P4_6_4 -->|"attempt, score, feedback"| E2
    D19 -->|"own attempt, POST status"| P4_6_4
    D14 -->|"question options"| P4_6_4

    E2 -->|"answers"| P4_6_5
    P4_6_5 -->|"score, feedback"| E2
    D19 -->|"attempt and items"| P4_6_5
    D14 -->|"correct options"| P4_6_5
    D18 -->|"test owner path"| P4_6_5
    D7 -->|"session topic"| P4_6_5
    D6 -->|"class tutor"| P4_6_5
    D1 -->|"tutor user"| P4_6_5
    P4_6_5 -->|"graded attempt and items"| D19
    P4_6_5 -->|"pre-test taken notice"| D3
```

| Process | What it does | Code |
|---|---|---|
| 4.6.1 List Class Session Tests | For an actively enrolled learner, lists the class's sessions with the test (a DRAFT test is shown as no test) and the learner's own PRE/POST attempts | `GET learner/classes/[classId]/session-tests` |
| 4.6.2 Check Enrollment & Test Window | Checks that session tests are enabled, the learner is enrolled and not withdrawn, the class is not under moderation or (for an in-progress attempt) cancelled, the session belongs to the class, and the test is not DRAFT. Applies the window rules: a 15-minute grace period after a close, PRE closed once the session is COMPLETED, cancelled sessions refused | `sessionTestAccess.ts:loadEnrolledSession`, `checkLearnerAttemptAccess`; `sessionTestWindow.ts:attemptWindowError` |
| 4.6.3 Start or Resume Attempt | Resumes an IN_PROGRESS attempt; refuses one already SUBMITTED. A new start is blocked if the test is CLOSED, the session is cancelled, POST has not been opened, or the PRE window has closed. Creates the attempt with a snapshot of the item list and time limit. A unique-key race (P2002) is treated as a resume | `POST learner/classes/[classId]/sessions/[sessionId]/test/[kind]/start` |
| 4.6.4 Show Own Attempt | Returns the learner's own attempt (404 for anyone else's). The score is shown once submitted. Correct answers are revealed only after this learner has submitted the POST attempt | `GET learner/session-test-attempts/[attemptId]`; `sessionTestFeedback.ts:canRevealLearnerSessionAnswers` |
| 4.6.5 Grade & Submit Attempt | Grades the answers, claims the attempt with a conditional update, rechecks access inside the transaction, and stores per-item results. A PRE submission notifies the class tutor | `POST learner/session-test-attempts/[attemptId]/submit`; `gradeAttempt.ts:gradeAttempt`, `notifications.ts:notify` |

## Level 3 — 4.7 Report Test Results & Progress

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P4_5("4.5<br/>Build & Run Session Tests"):::proc
    P4_7_1("4.7.1<br/>Build Session<br/>Test Results"):::proc
    P4_7_2("4.7.2<br/>Build Class Roll-up"):::proc
    P4_7_3("4.7.3<br/>Show Learner Attempt"):::proc
    P4_7_4("4.7.4<br/>Build Learner Progress"):::proc
    P4_7_5("4.7.5<br/>List Session Tests"):::proc
    P4_7_6("4.7.6<br/>Review Qualifying Attempts"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store

    E3 -->|"results request"| P4_7_1
    E3 -->|"roll-up request"| P4_7_2
    E3 -->|"attempt drill-down"| P4_7_3
    P4_5 -->|"owned test"| P4_7_1
    P4_5 -->|"owned class"| P4_7_2
    P4_5 -->|"owned test"| P4_7_3

    E4 -->|"test id"| P4_7_1
    P4_7_1 -->|"pre/post results"| E3
    P4_7_1 -->|"pre/post results"| E4
    D18 -->|"test and question links"| P4_7_1
    D7 -->|"session"| P4_7_1
    D6 -->|"class"| P4_7_1
    D8 -->|"enrollments"| P4_7_1
    D1 -->|"learner anonymous IDs"| P4_7_1
    D14 -->|"question prompts"| P4_7_1
    D19 -->|"submitted attempts"| P4_7_1

    P4_7_2 -->|"per-session averages"| E3
    D6 -->|"class"| P4_7_2
    D7 -->|"sessions"| P4_7_2
    D18 -->|"session tests"| P4_7_2
    D19 -->|"submitted scores"| P4_7_2

    E4 -->|"test and attempt id"| P4_7_3
    P4_7_3 -->|"graded attempt"| E3
    P4_7_3 -->|"graded attempt"| E4
    D19 -->|"attempt and items"| P4_7_3
    D14 -->|"questions and options"| P4_7_3
    D18 -->|"test title"| P4_7_3
    D1 -->|"learner anonymous ID"| P4_7_3

    E2 -->|"progress request, class"| P4_7_4
    P4_7_4 -->|"own pre/post series"| E2
    D8 -->|"own enrollments"| P4_7_4
    D6 -->|"classes"| P4_7_4
    D7 -->|"sessions"| P4_7_4
    D18 -->|"non-draft tests"| P4_7_4
    D19 -->|"own submitted attempts"| P4_7_4

    E4 -->|"status, subject, search"| P4_7_5
    P4_7_5 -->|"session test list"| E4
    D18 -->|"tests, question counts"| P4_7_5
    D7 -->|"sessions"| P4_7_5
    D6 -->|"classes"| P4_7_5
    D1 -->|"tutor anonymous IDs"| P4_7_5
    D19 -->|"attempt counts"| P4_7_5

    E4 -->|"filters, attempt id"| P4_7_6
    P4_7_6 -->|"quiz attempts,<br/>full graded detail"| E4
    D15 -->|"qualifying attempts"| P4_7_6
    D14 -->|"questions and options"| P4_7_6
    D1 -->|"tutor anonymous IDs"| P4_7_6
```

| Process | What it does | Code |
|---|---|---|
| 4.7.1 Build Session Test Results | For one test: PRE vs POST per learner (anonymousId and attempt ids only), per-question correct rates, averages, and the mean of per-learner deltas over paired learners | `GET tutor/.../test/results`, `GET admin/session-tests/[testId]/results` → `sessionTestResults.ts:buildSessionTestResults` |
| 4.7.2 Build Class Roll-up | One row per class session: average PRE, POST and delta. A session without a test shows null, not zero | `GET tutor/classes/[classId]/test-results` → `sessionTestResults.ts:buildClassSessionTestRollup` |
| 4.7.3 Show Learner Attempt | One learner's graded attempt with answers revealed. The learner appears only by `anonymousId`. The attempt must belong to the given test | `GET tutor/.../test/attempts/[attemptId]`, `GET admin/session-tests/[testId]/attempts/[attemptId]` |
| 4.7.4 Build Learner Progress | The learner's own PRE/POST scores and delta per published test, sorted by session date. No tutor identity and no class averages | `GET learner/progress` → `progress/learner.ts:getLearnerProgress` |
| 4.7.5 List Session Tests | Pages every session test with class code, subject, tutor anonymousId, and question and attempt counts. Read-only | `GET admin/session-tests` |
| 4.7.6 Review Qualifying Attempts | Pages tutor quiz attempts by subject, topic, status and anonymousId. Detail view includes the full answer review | `GET admin/assessment-attempts`, `GET admin/assessment-attempts/[attemptId]` |

## Level 3 — 4.8 Configure Assessments

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P4_8_1("4.8.1<br/>Show Quiz Settings"):::proc
    P4_8_2("4.8.2<br/>Update Quiz Settings"):::proc

    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    E4 -->|"settings request"| P4_8_1
    P4_8_1 -->|"resolved quiz settings"| E4
    D22 -->|"assessment setting rows"| P4_8_1

    E4 -->|"question count, pass %,<br/>min bank size, time limit"| P4_8_2
    P4_8_2 -->|"resolved quiz settings"| E4
    P4_8_2 -->|"upserted setting rows"| D22
    D22 -->|"assessment setting rows"| P4_8_2
    P4_8_2 -->|"config updated entry"| D21
```

| Process | What it does | Code |
|---|---|---|
| 4.8.1 Show Quiz Settings | Reads the four `assessment*` PlatformSetting rows and falls back to `ASSESSMENT_DEFAULTS` (5 questions, 80%, bank of 5, untimed) when a row is missing or invalid | `GET admin/assessment-configs`; `settings.ts:getAssessmentConfig`, `assessmentConfig.ts` |
| 4.8.2 Update Quiz Settings | Upserts only the fields sent and writes one audit entry, in one transaction, then returns the resolved config | `PATCH admin/assessment-configs` |

## Notes

- **Two kinds of assessment.** The qualifying quiz (4.2/4.3) uses D15 and reads only qualification-eligible
  `BANK` questions (`qualificationQuestionWhere`: active, APPROVED, with documented reviewer evidence or
  `ADMIN_APPROVAL`). Tutor-authored questions can never count toward `minBankSize` or certification.
  Session tests (4.5/4.6) use D18/D19, and may mix active `BANK` questions with the tutor's own
  `TUTOR` questions. Both use `gradeAttempt()`: an unanswered question counts as wrong, and the score is a rounded %.
- **Content freezing.** A question's content cannot change once it is in use: `lockedAt` is set, it has quiz or test items, it has a
  newer version, or it is on a non-draft test. Admins then create a corrected version (4.1.4) instead.
  `lockedAt` is set when a quiz attempt is opened (4.2.3), when a test is published (4.5.6), and on
  qualification approval (4.1.5). A test's question set cannot change once it is published or attempted.
- **Concurrency.** Writes take row locks (`SELECT … FOR UPDATE` on `assessment_questions`, `session_tests`,
  or `tutor_profiles`) inside `ReadCommitted` transactions, then recheck state. Submissions claim the attempt with
  `updateMany({ status: "IN_PROGRESS" })` and roll back if the claim count is not 1. A learner's concurrent
  start is resolved by the compound unique key (P2002 → resume).
- **Auto-certification.** Decided by the `autoCertifyOnAssessmentPass` setting, which is read before the submit
  transaction. Grading (4.2.4) and the certification upsert (4.3.3) run in one transaction. An attempt whose
  questions lost eligibility while it was in progress is stored with `certificationEligible: false` and does not change the certification.
- **Settings switches (D22).** `sessionTestsEnabled` controls test creation, publishing, post-test opening, and every
  learner start, read and submit. `requireCertificationForClassCreation` limits a tutor's access to bank
  questions (answer keys) to topics they are certified in (4.5.1, 4.5.3, 4.5.5).
- **Notification fan-out (D3).** New question request → every active `ADMIN` (not `SUPER_ADMIN`). Request
  outcome and certification decision → the tutor. Test published while the session is SCHEDULED, and post-test
  opened → every non-withdrawn enrolled learner. PRE attempt submitted → the class tutor. Auto-certification and the
  PENDING/REJECTED quiz outcome send no notification.
- **Privacy.** Tutor and admin result views and drill-downs show learners only by `anonymousId`
  (`buildSessionTestResults`, the attempt drill-downs). Learner progress has no tutor identity and no class
  averages, which could identify classmates in small classes. The notice to admins about a question request names the tutor by
  `anonymousId`. Only the admin certification queue (4.3.4) returns tutor names and emails, which is admin-only.
  Learners get 404, not 403, for other learners' attempt ids, and a DRAFT test looks the same as no test.
- **Answer keys.** Tutors never see the quiz answer key, even after submitting (`revealAnswers: false`). Learners see
  correct answers only after their POST attempt is submitted. Admins see everything.
- **Audit log (D21).** Every admin write in 4.1, 4.3.5, 4.4.4 and 4.8.2 writes an entry. Bulk approval writes one entry per
  question, including a SHA-256 hash of its content.
