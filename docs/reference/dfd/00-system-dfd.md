# Katuwang — System DFD (Level 0 to Level 3)

Source: `src/app/api/**/route.ts` and `src/lib/**` on `feat/device-rate-limiting`. Notation: external entities are square boxes, processes are rounded boxes, data stores are cylinders. Each Level 1 process maps to one module file.

Module files: [01 User Management](01-user-management.md) · [02 Session Management](02-session-management.md) · [03 Tutor Matching](03-tutor-matching.md) · [04 Assessment](04-assessment.md) · [05 Chatbot](05-chatbot-assistant.md) · [06 Analytics, Moderation & Admin](06-analytics-moderation-admin.md)

## Level 0 — Context diagram

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    V[Public visitor]
    CRON[Certificate job scheduler]
    MAIL[SMTP mail server]
    UP[UploadThing file storage]

    K((0 Katuwang platform))

    L -- "register, search, enroll, sessions, reports" --> K
    K -- "class lists, schedules, certificates, notifications" --> L
    T -- "classes, sessions, tests, question bank, appeals" --> K
    K -- "rosters, results, certifications, notifications" --> T
    A -- "approvals, moderation, catalog, settings" --> K
    K -- "reports, audit log, analytics, account actions" --> A
    V -- "contact messages, chatbot questions" --> K
    K -- "chatbot answers" --> V
    CRON -- "bearer-authenticated job trigger" --> K
    K -- "verification, reset, recovery, certificate emails" --> MAIL
    K -- "profile image uploads" --> UP
    UP -- "image URLs" --> K
```

## Level 1 — Six modules and shared stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    V[Public visitor]
    MAIL[SMTP mail server]
    UP[UploadThing file storage]

    G(["0 Request gateway: auth, RBAC, rate limit"])
    P1(["1 User management"])
    P2(["2 Session management"])
    P3(["3 Tutor matching"])
    P4(["4 Assessment"])
    P5(["5 Chatbot"])
    P6(["6 Analytics, moderation & admin"])

    DB[("D1 MySQL database via Prisma")]
    RL[("D2 Rate-limit windows, in process memory")]

    L --> G
    T --> G
    A --> G
    V --> G
    G --> P1 & P2 & P3 & P4 & P5 & P6
    G <--> RL

    P1 <--> DB
    P2 <--> DB
    P3 <--> DB
    P4 <--> DB
    P5 <--> DB
    P6 <--> DB

    P1 --> MAIL
    P2 --> MAIL
    P4 --> MAIL
    P1 <--> UP
    P1 -- "account status, verification" --> L
    P2 -- "schedule, certificate" --> L
    P3 -- "ranked classes" --> L
    P4 -- "scores, certifications" --> T
    P5 -- "answers" --> V
    P6 -- "analytics, reports" --> A
    V -- "contact form" --> P6
```

Notes:

- `D1` is one MySQL database. Each process reads and writes only the tables of its module (see the module files). The shared cross-module reads are listed in Level 2.
- `D2` is not in the database. `src/lib/rateLimit.ts` keeps its windows in a `Map` in process memory, so limits are per server process.
- The certificate job (`/api/internal/certificate-jobs`) is started by an external scheduler with a bearer secret. It belongs to module 2.

## Level 2 — Cross-module data exchange

Each row is a data store that one module writes and another module reads. Only the shared links are shown here; the full processes are in the module files.

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    P1(["1 User management"])
    P2(["2 Session management"])
    P3(["3 Tutor matching"])
    P4(["4 Assessment"])
    P5(["5 Chatbot"])
    P6(["6 Analytics, moderation & admin"])

    D_USERS[("users, tutor_profiles")]
    D_CLASS[("tutor_classes, class_sessions, class_enrollments")]
    D_REQ[("topic_requests, class_recommendations")]
    D_ASSESS[("assessment_questions, assessment_attempts, topic_certifications")]
    D_TEST[("session_tests, session_test_attempts")]
    D_MISS[("chatbot_misses")]
    D_MOD[("reports, class_appeals, audit_logs, contact_messages")]

    P1 -- "writes accounts, status" --> D_USERS
    D_USERS -- "account status, tutor profile" --> P2 & P3 & P4 & P6
    P2 -- "writes classes, enrollments" --> D_CLASS
    D_CLASS -- "scheduled sessions for clash checks" --> P3
    D_CLASS -- "class fields for match" --> P3
    P3 -- "writes requests, recommendations" --> D_REQ
    D_REQ -- "accepted request creates class" --> P2
    P4 -- "writes qualification results" --> D_ASSESS
    D_ASSESS -- "certified topics" --> P2 & P3
    P2 -- "session creates test" --> D_TEST
    D_TEST -- "pre/post results" --> P6
    P5 -- "writes unmatched queries" --> D_MISS
    P5 -- "recommend reads active classes" --> D_CLASS
    P6 -- "writes reports, appeals, audit" --> D_MOD
    D_MOD -- "suspensions, class status" --> P2 & P1
```

## Level 3 — End-to-end flows across modules

### 3a. Tutor journey: apply, qualify, teach

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    T[Tutor]
    A[Admin]

    P11(["1.1 Register and verify email"])
    P41(["4.2 Take qualifying assessment"])
    P42(["4.3 Grade attempt"])
    P43(["4.4 Certify topic"])
    P21(["2.1 Create class and sessions"])
    P22(["2.2 Students enroll"])
    P63(["6.3 Appeal or report class"])

    DB1[("users, tutor_profiles")]
    DB2[("assessment_attempts, topic_certifications")]
    DB3[("tutor_classes, class_sessions")]
    DB4[("reports, class_appeals")]

    T --> P11 --> DB1
    T --> P41 --> DB2
    DB2 --> P42
    P42 --> DB2
    A --> P43 --> DB2
    DB2 -- "certified topics" --> P21
    T --> P21 --> DB3
    DB3 --> P22
    T --> P63 --> DB4
    A --> P63
```

### 3b. Learner journey: search, enroll, learn, certificate

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    CRON[Certificate job scheduler]
    MAIL[SMTP mail server]

    P32(["3.2 Search and rank classes"])
    P33(["3.3 File topic request"])
    P22(["2.2 Enroll in class"])
    P24(["2.4 Complete class, issue certificate"])
    P24b(["2.4 Email certificate job"])

    DB_C[("tutor_classes, class_sessions, class_enrollments")]
    DB_R[("topic_requests")]
    DB_CERT[("completion_certificates")]

    L --> P32 --> DB_C
    DB_C --> P32 --> L
    L --> P33 --> DB_R
    L --> P22 --> DB_C
    P24 --> DB_CERT
    DB_C -- "class completed" --> P24
    CRON --> P24b
    DB_CERT --> P24b --> MAIL --> L
```
