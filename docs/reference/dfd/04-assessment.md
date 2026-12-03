# Module 4 — Assessment: DFD (Level 0 to Level 3)

Two separate flows. Do not conflate them.

- **Tutor qualifying quiz:** the admin-authored question bank grades a tutor's attempt. A pass makes the topic eligible for certification, and an admin or the quiz result sets it to `CERTIFIED`.
- **Session tests:** learner pre-test and post-test per class session. Results are diagnostic only.

Sources: `src/app/api/{tutor/assessments,tutor/questions,tutor/question-bank,tutor/topic-certifications,tutor/question-requests,admin/assessment-*,admin/certifications,admin/question-requests,admin/session-tests,learner/session-test-attempts,learner/classes/[classId]/session-tests,tutor/classes/[classId]/sessions/[sessionId]/test}`, `src/lib/{assessmentSubmission,assessmentSerialize,assessmentStatus,attemptDeadline,qualificationBank,certificationApproval,sessionTestWindow,sessionTestResults,sessionTestAccess}.ts`.

## Level 0 — Context

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]

    P0((0 Assessment))

    T -- "take quiz, author questions, request question" --> P0
    P0 -- "scores, certification status" --> T
    L -- "take pre or post session test" --> P0
    P0 -- "test questions, results" --> L
    A -- "review questions, approve certification, set test windows" --> P0
    P0 -- "review queue, diagnostics" --> A
```

## Level 1 — Processes and stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]

    P1(["4.1 Author and review question bank"])
    P2(["4.2 Run tutor qualifying quiz"])
    P3(["4.3 Certify topic"])
    P4(["4.4 Run session pre and post test"])

    D1[("assessment_questions, assessment_options")]
    D2[("assessment_attempts, assessment_attempt_items")]
    D3[("topic_certifications")]
    D4[("session_tests, session_test_questions")]
    D5[("session_test_attempts, session_test_attempt_items")]
    D6[("question_requests")]

    T --> P1
    A --> P1
    P1 <--> D1
    T --> P2
    D1 -- "bank questions" --> P2
    P2 <--> D2
    P2 -- "eligible" --> P3
    A --> P3
    P3 <--> D3
    T --> D6
    A --> D6
    A --> P4 --> D4
    L --> P4
    D4 -- "questions" --> P4
    P4 <--> D5
    P4 -- "results" --> L
```

## Level 2 — Detail of each process

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    T[Tutor]
    A[Admin]
    L[Learner]

    subgraph P2 [4.2 Tutor qualifying quiz]
      P21(["4.2.1 Create attempt, snapshot time limit"])
      P22(["4.2.2 Serve items from bank, no answers"])
      P23(["4.2.3 Submit before deadline"])
      P24(["4.2.4 Grade items, compute scorePercent"])
      P25(["4.2.5 Set status PASSED or FAILED"])
    end
    subgraph P3 [4.3 Certify topic]
      P31(["4.3.1 Qualifying pass sets eligibility"])
      P32(["4.3.2 Admin manual approval or review"])
      P33(["4.3.3 Set CERTIFIED with approval method"])
    end
    subgraph P4 [4.4 Session test]
      P41(["4.4.1 Check test window PRE or POST"])
      P42(["4.4.2 Create or resume attempt, one per kind"])
      P43(["4.4.3 Submit and grade"])
      P44(["4.4.4 Show results and gain"])
    end

    DB2[("assessment_attempts, assessment_attempt_items")]
    DB3[("topic_certifications")]
    DB5[("session_test_attempts, session_test_attempt_items")]
    DB4[("session_tests")]
    BANK[("assessment_questions, assessment_options")]

    T --> P21 --> DB2
    BANK --> P22 --> T
    P22 --> P23 --> P24 --> DB2
    P24 --> P25 --> DB2
    P25 --> P31 --> DB3
    A --> P32 --> P33 --> DB3
    P31 --> P33
    L --> P41 --> DB4
    P41 --> P42 --> DB5
    P42 --> P43 --> DB5
    P43 --> P44 --> L
```

## Level 3 — Session test window and grading (4.4 in detail)

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    DB[("session_tests, session_test_attempts, session_test_attempt_items")]

    S1(["4.4.1 Load test, kind PRE or POST"])
    S2(["4.4.2 Check window: PRE before pretestClosedAt, POST after posttestOpenedAt, not closed"])
    S3(["4.4.3 Check learner is enrolled"])
    S4(["4.4.4 Create attempt with timeLimit snapshot"])
    S5(["4.4.5 Save answers"])
    S6(["4.4.6 Submit: grade each item, set scorePercent"])
    S7(["4.4.7 Compare PRE and POST for gain"])

    L --> S1 --> DB
    S1 --> S2 --> S3 --> S4 --> DB
    L --> S5 --> DB
    L --> S6 --> DB
    S6 --> S7 --> L
```
