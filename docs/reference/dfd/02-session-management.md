# Module 2 — Session Management: DFD (Level 0 to Level 3)

Covers the subject and topic catalog, tutor classes and sessions, learner enrollment and withdrawal, rosters and schedules, class completion, and completion certificates.

Sources: `src/app/api/{classes,tutor/classes,tutor/schedule,tutor/students,admin/subjects,admin/classes,certificates,internal/certificate-jobs,admin/completion-certificates}`, `src/lib/{subjects,subjectCatalog,classQueries,classSessions,classLocks,classTeachingPolicy,scheduleDates,sessionOverlap,certificates/*}.ts`.

## Level 0 — Context

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    CRON[Certificate job scheduler]
    MAIL[SMTP mail server]

    P0((0 Session management))

    T -- "create class, sessions, roster queries" --> P0
    P0 -- "class, schedule, roster" --> T
    L -- "browse, enroll, withdraw, download certificate" --> P0
    P0 -- "enrollment result, certificate PDF" --> L
    A -- "catalog, class oversight, retry certificate" --> P0
    CRON -- "bearer job trigger" --> P0
    P0 -- "certificate email" --> MAIL
```

## Level 1 — Processes and stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    CRON[Certificate job scheduler]
    MAIL[SMTP mail server]

    P1(["2.1 Maintain subject and topic catalog"])
    P2(["2.2 Create class and sessions"])
    P3(["2.3 Enroll and withdraw"])
    P4(["2.4 Rosters and schedules"])
    P5(["2.5 Complete class and issue certificate"])

    D1[("D1 subjects, topics")]
    D2[("D2 tutor_classes, class_topics, class_sessions")]
    D3[("D3 class_enrollments")]
    D4[("D4 completion_certificates")]
    D5[("D5 users, tutor_profiles")]

    A --> P1 <--> D1
    T --> P2 <--> D2
    D1 -- "valid subject and topic" --> P2
    D5 -- "tutor is certified" --> P2
    L --> P3 <--> D3
    D2 -- "capacity, status, schedule" --> P3
    T & L --> P4
    D2 & D3 --> P4 --> T
    A --> P2
    D2 -- "completedAt set" --> P5
    P5 --> D4
    CRON --> P5
    D4 --> P5 --> MAIL --> L
```

## Level 2 — Detail of each process

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    T[Tutor]
    L[Learner]
    CRON[Certificate job scheduler]
    MAIL[SMTP mail server]

    subgraph P2 [2.0 Create class and sessions]
      P21(["2.1 Validate class form and grade"])
      P22(["2.2 Check teaching policy and topics"])
      P23(["2.3 Check session overlap for tutor"])
      P24(["2.4 Write class code, class and sessions"])
    end
    subgraph P3 [2.0 Enroll]
      P31(["2.5 Lock class"])
      P32(["2.6 Check capacity, status and schedule clash"])
      P33(["2.7 Create or reactivate enrollment"])
    end
    subgraph P5 [2.0 Complete and certify]
      P51(["2.8 Issue certificate snapshot"])
      P52(["2.9 Job: lease due certificates"])
      P53(["2.10 Render PDF and send email"])
      P54(["2.11 Record sent or retry"])
    end

    D2[("tutor_classes, class_topics, class_sessions")]
    D3[("class_enrollments")]
    D4[("completion_certificates")]

    T --> P21 --> P22 --> P23 --> P24 --> D2
    L --> P31 --> P32 --> P33 --> D3
    D2 --> P32
    D3 --> P32
    D2 -- "class completed" --> P51 --> D4
    CRON --> P52 --> D4
    D4 --> P53 --> MAIL --> L
    P53 --> P54 --> D4
```

## Level 3 — Enrollment transaction (2.3 in detail)

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    DB[("tutor_classes, class_sessions, class_enrollments")]

    S1(["3.1 Begin transaction"])
    S2(["3.2 Lock class row"])
    S3(["3.3 Count active enrollments vs maxStudents"])
    S4(["3.4 Load learner's enrolled sessions"])
    S5(["3.5 Reject if any session overlaps"])
    S6(["3.6 Insert or update enrollment"])
    S7(["3.7 Commit and return result"])

    L -- "enroll request" --> S1 --> S2 --> DB
    S2 --> S3 --> DB
    S3 --> S4 --> DB
    S4 --> S5
    S5 -- "no clash" --> S6 --> DB
    S6 --> S7 --> L
    S5 -- "clash or full" --> L
```

## Level 3 — Certificate job lifecycle (2.5 in detail)

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    CRON[Scheduler with bearer secret]
    DB[("completion_certificates")]
    MAIL[SMTP mail server]

    S1(["5.1 Authenticate bearer token"])
    S2(["5.2 Find due PENDING or lapsed rows"])
    S3(["5.3 Claim row with lease token and expiry"])
    S4(["5.4 Render PDF from snapshot"])
    S5(["5.5 Send email with attachment"])
    S6(["5.6 Mark SENT, or FAILED with attempts and next try"])

    CRON --> S1 --> S2 --> DB
    S2 --> S3 --> DB
    S3 --> S4 --> DB
    S4 --> S5 --> MAIL
    S5 --> S6 --> DB
```
