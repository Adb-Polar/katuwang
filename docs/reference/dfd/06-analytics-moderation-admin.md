# Module 6 — Analytics, Moderation & Platform Admin: DFD (Level 0 to Level 3)

Covers abuse reports (learners and tutors), class appeals, contact messages, notifications, the audit log, platform settings, analytics dashboards, and CSV/PDF reports.

Sources: `src/app/api/{learner/report,learner/reports,tutor/report,tutor/reports,tutor/classes/[classId]/appeal,admin/reports,admin/abuse-reports,admin/class-appeals,admin/contact-messages,admin/audit-log,admin/settings,notifications,contact}`, `src/lib/{moderation,reports/*,reportViolations,analyticsCharts,auditLog,settings,notifications}.ts`.

## Level 0 — Context

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    V[Public visitor]
    L[Learner]
    T[Tutor]
    A[Admin]

    P0((0 Analytics, moderation and admin))

    V -- "contact message" --> P0
    L -- "file report, view my reports" --> P0
    T -- "file report, appeal class, view reports" --> P0
    P0 -- "notifications, report outcome" --> L
    P0 -- "notifications, appeal outcome" --> T
    A -- "resolve reports, decide appeals, settings" --> P0
    P0 -- "analytics, audit log, CSV and PDF reports" --> A
```

## Level 1 — Processes and stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    V[Public visitor]

    P1(["6.1 File and review reports"])
    P2(["6.2 Appeal and decide class status"])
    P3(["6.3 Handle contact messages"])
    P4(["6.4 Notifications"])
    P5(["6.5 Analytics and report export"])
    P6(["6.6 Audit log and settings"])

    D1[("reports, report_violations")]
    D2[("class_appeals, tutor_classes")]
    D3[("contact_messages")]
    D4[("notifications")]
    D5[("audit_logs, platform_settings")]
    D6[("users, tutor_classes, class_sessions, class_enrollments, assessment_attempts, session_test_attempts")]

    L --> P1
    T --> P1
    P1 <--> D1
    T --> P2
    P2 <--> D2
    A --> P2
    V --> P3
    P3 --> D3
    A --> P3
    D3 <--> P3
    P1 --> P4
    P2 --> P4
    P3 --> P4
    P4 --> D4
    D4 --> L
    D4 --> T
    D4 --> A
    A --> P5
    D6 --> P5
    P5 --> A
    A --> P6
    P6 <--> D5
    P1 --> P6
    P2 --> P6
```

## Level 2 — Detail of each process

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]

    subgraph P1 [6.1 Reports]
      P11(["6.1.1 Validate target and violations"])
      P12(["6.1.2 Create report, violations"])
      P13(["6.1.3 Admin resolve or dismiss with note"])
    end
    subgraph P2 [6.2 Appeals]
      P21(["6.2.1 Tutor appeals class suspension"])
      P22(["6.2.2 Admin approve or reject"])
      P23(["6.2.3 Approve reinstates class status"])
    end
    subgraph P5 [6.5 Analytics]
      P51(["6.5.1 Aggregate users, classes, certifications, enrollment"])
      P52(["6.5.2 Score-gain from pre and post tests"])
      P53(["6.5.3 Export CSV or PDF"])
    end

    DB1[("reports, report_violations")]
    DB2[("class_appeals, tutor_classes")]
    DB4[("notifications")]
    DB5[("audit_logs")]
    DBA[("users, tutor_classes, class_enrollments, topic_certifications, session_test_attempts")]

    L --> P11 --> P12 --> DB1
    T --> P12
    A --> P13 --> DB1
    P13 --> DB5
    P13 --> DB4
    T --> P21 --> DB2
    A --> P22 --> DB2
    P22 --> P23 --> DB2
    P23 --> DB5
    P23 --> DB4
    DBA --> P51
    DBA --> P52
    P51 --> P53
    P52 --> P53
    P53 --> A
```

## Level 3 — Report resolution and notification (6.1.3 in detail)

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    A[Admin]
    REP[("reports")]
    AUD[("audit_logs")]
    NOTE[("notifications")]

    S1(["6.1.3.1 Load pending report"])
    S2(["6.1.3.2 Require resolution note or dismissal reason"])
    S3(["6.1.3.3 Set status RESOLVED or DISMISSED, reviewedBy, reviewedAt"])
    S4(["6.1.3.4 Write audit entry"])
    S5(["6.1.3.5 Notify reporter"])

    A --> S1 --> REP
    S1 --> S2 --> S3 --> REP
    S3 --> S4 --> AUD
    S3 --> S5 --> NOTE
```
