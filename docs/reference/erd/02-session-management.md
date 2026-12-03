# Module 2 — Session Management

Classes (course containers), their topics and sessions, learner enrollment, completion certificates, and class moderation (appeals and abuse reports).

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `TutorClass`, `ClassTopic`, `ClassSession`, `ClassEnrollment`, `CompletionCertificate`, `ClassAppeal`, `Report`, `ReportViolation`  
**Context tables:** `User`, `TutorProfile`

```mermaid
erDiagram
    TutorClass {
        string id PK
        string code UK
        string tutorProfileId FK
        string subject
        GradeLevel gradeLevel "nullable"
        text description "nullable"
        int maxStudents
        string building "nullable"
        string room "nullable"
        string meetingLink "nullable"
        boolean published
        ClassStatus status
        text suspendedReason "nullable"
        datetime suspendedUntil "nullable"
        datetime completedAt "nullable"
        datetime createdAt
        datetime updatedAt
    }
    ClassTopic {
        string id PK
        string classId FK
        string topic
    }
    ClassSession {
        string id PK
        string classId FK
        string topic
        datetime scheduledAt
        int duration
        SessionStatus status
        datetime createdAt
        datetime updatedAt
    }
    ClassEnrollment {
        string id PK
        string classId FK
        string learnerId FK
        datetime enrolledAt
        datetime withdrawnAt "nullable"
    }
    CompletionCertificate {
        string id PK
        string certificateNumber UK
        string learnerId FK
        string tutorId FK
        string classId FK
        string learnerName
        string tutorName
        string subjectName
        string classCode
        datetime completedAt
        datetime issuedAt
        bytes pdf "nullable"
        CertificateEmailStatus emailStatus
        datetime emailSentAt "nullable"
        int attempts
        datetime nextAttemptAt "nullable"
        string leaseToken "nullable"
        datetime leaseExpiresAt "nullable"
        string lastError "nullable"
        datetime createdAt
        datetime updatedAt
    }
    ClassAppeal {
        string id PK
        string classId FK
        string tutorProfileId FK
        text reason
        ClassAppealStatus status
        text reviewNote "nullable"
        string reviewedById FK "nullable"
        datetime reviewedAt "nullable"
        datetime createdAt
    }
    Report {
        string id PK
        string reporterId FK
        ReportTargetType targetType
        string reportedTutorProfileId FK "nullable"
        string classId FK "nullable"
        string reportedLearnerId FK "nullable"
        text details "nullable"
        ReportStatus status
        text resolutionNote "nullable"
        string reviewedById FK "nullable"
        datetime reviewedAt "nullable"
        datetime createdAt
    }
    ReportViolation {
        string id PK
        string reportId FK
        ReportViolationType type
    }
    User {
        string id PK
        string anonymousId UK
        Role role
        GradeLevel gradeLevel
        AccountStatus status
    }
    TutorProfile {
        string id PK
        string userId FK,UK
    }

    User ||--o| TutorProfile : "userId"
    TutorProfile ||--o{ TutorClass : "tutorProfileId"
    TutorClass ||--o{ ClassTopic : "classId"
    TutorClass ||--o{ ClassSession : "classId"
    TutorClass ||--o{ ClassEnrollment : "classId"
    User ||--o{ ClassEnrollment : "learnerId"
    TutorClass ||--o{ CompletionCertificate : "classId"
    User ||--o{ CompletionCertificate : "learnerId"
    User ||--o{ CompletionCertificate : "tutorId"
    TutorClass ||--o{ ClassAppeal : "classId"
    TutorProfile ||--o{ ClassAppeal : "tutorProfileId"
    User |o--o{ ClassAppeal : "reviewedById"
    User ||--o{ Report : "reporterId"
    TutorProfile |o--o{ Report : "reportedTutorProfileId"
    TutorClass |o--o{ Report : "classId"
    User |o--o{ Report : "reportedLearnerId"
    User |o--o{ Report : "reviewedById"
    Report ||--o{ ReportViolation : "reportId"
```

## Notes

- `ClassEnrollment` resolves the many-to-many between learners (`User`) and `TutorClass`; `@@unique([classId, learnerId])` allows one row per pair.
- `CompletionCertificate.tutorId` points at `User`, **not** `TutorProfile`. Learner, tutor and class FKs are `onDelete: Restrict`, so an issued certificate blocks deleting them. One certificate per learner per class (`@@unique([classId, learnerId])`). Names and class code are snapshotted on purpose.
- `Report` has one required reporter and three optional targets (tutor profile, class, learner); `targetType` says which is set. `ReportViolation` lists the reasons, one row per `(reportId, type)`.
- `ClassTopic.topic`, `ClassSession.topic` and `TutorClass.subject` are plain strings, not FKs to the curriculum catalog (see module 7).
- `ClassSession` → `SessionTest` (one-to-one) is drawn in module 4b.
