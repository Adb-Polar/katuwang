# Module 6 — Analytics, Moderation & Platform Admin

Admin-facing audit log, reports and appeals, contact messages, notifications, platform settings, and seeded-data rebuild archives. The analytics dashboard is computed from the tables in modules 1, 2, 4 and this one.

Tables: `audit_logs`, `platform_settings`, `seed_data_rebuilds`, `notifications`, `contact_messages`, `class_appeals`, `reports`, `report_violations`.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    AuditLog {
        string id PK
        string adminId FK
        string action
        string targetType
        string targetId
        string reason
        datetime createdAt
    }
    PlatformSetting {
        string key PK
        string value
        datetime updatedAt
    }
    SeedDataRebuild {
        string id PK
        string revision
        string adminId
        string reason
        bytes backup
        string backupSha256
        json summary
        datetime createdAt
    }
    Notification {
        string id PK
        string userId FK
        string type
        string message
        string link
        datetime readAt
        datetime createdAt
    }
    ContactMessage {
        string id PK
        string name
        string email
        ContactCategory category
        string message
        ContactMessageStatus status
        string handledById FK
        datetime handledAt
        datetime createdAt
    }
    ClassAppeal {
        string id PK
        string classId FK
        string tutorProfileId FK
        string reason
        ClassAppealStatus status
        string reviewNote
        string reviewedById FK
        datetime reviewedAt
    }
    Report {
        string id PK
        string reporterId FK
        ReportTargetType targetType
        string reportedTutorProfileId FK
        string classId FK
        string reportedLearnerId FK
        string details
        ReportStatus status
        string resolutionNote
        string reviewedById FK
        datetime reviewedAt
    }
    ReportViolation {
        string id PK
        string reportId FK
        ReportViolationType type
    }

    User ||--o{ AuditLog : "acts as admin"
    User ||--o{ Notification : "receives"
    User |o--o{ ContactMessage : "handles"
    User |o--o{ ClassAppeal : "reviews"
    TutorProfile ||--o{ ClassAppeal : "appeals"
    TutorClass ||--o{ ClassAppeal : "is appealed"
    User ||--o{ Report : "files"
    User ||--o{ Report : "is reported (learner)"
    User |o--o{ Report : "reviews"
    TutorProfile |o--o{ Report : "is reported"
    TutorClass |o--o{ Report : "is reported"
    Report ||--o{ ReportViolation : "cites"
```

Notes:

- `ContactMessage` is not tied to a user account. Logged-out, suspended and banned senders can write in.
- `SeedDataRebuild` is a transactional archive for explicit seeded-data rebuilds. Accounts and authentication secrets are never included in the snapshot.
- `Report.reportedLearnerId` is set only when a tutor reports a learner (`targetType: LEARNER`).
- `ReportViolation` is unique per `(reportId, type)`.
