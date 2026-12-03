# Module 2 — Session Management

Tutors create classes (course containers). Each class holds sessions (meetings). Learners enroll. Completion certificates are issued when a class is completed.

Tables: `subjects`, `topics`, `tutor_classes`, `class_topics`, `class_sessions`, `class_enrollments`, `completion_certificates`.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    Subject {
        string id PK
        string slug UK
        string name UK
        int order
        boolean active
        json gradeLevels
        json curriculum
    }
    Topic {
        string id PK
        string subjectId FK
        string name
        int order
        boolean active
        json gradeLevels
        json curriculum
    }
    TutorClass {
        string id PK
        string code UK
        string tutorProfileId FK
        string subject
        GradeLevel gradeLevel
        int maxStudents
        string building
        string room
        string meetingLink
        boolean published
        ClassStatus status
        string suspendedReason
        datetime suspendedUntil
        datetime completedAt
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
    }
    ClassEnrollment {
        string id PK
        string classId FK
        string learnerId FK
        datetime enrolledAt
        datetime withdrawnAt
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
        CertificateEmailStatus emailStatus
        int attempts
    }

    Subject ||--o{ Topic : "contains"
    TutorClass ||--o{ ClassTopic : "covers"
    TutorClass ||--o{ ClassSession : "schedules"
    TutorClass ||--o{ ClassEnrollment : "has"
    TutorClass ||--o{ CompletionCertificate : "issues"
    ClassSession ||--o| SessionTest : "has"
    User ||--o{ ClassEnrollment : "enrolls as learner"
    User ||--o{ CompletionCertificate : "is learner on"
    User ||--o{ CompletionCertificate : "is tutor on"
    TutorProfile ||--o{ TutorClass : "teaches"
    TutorClass ||--o{ ClassRecommendation : "is recommended"
    TutorClass ||--o{ ClassAppeal : "is appealed"
    TutorClass |o--o{ Report : "is reported"
    TutorClass |o--o{ TopicRequest : "fulfills"
```

Notes:

- `TutorClass.subject` and `ClassTopic.topic` are strings, not foreign keys to `Subject`/`Topic`. See the findings in `00-full-erd.md`.
- `ClassSession` is linked one-to-one to `SessionTest` in module 4.
- `CompletionCertificate` stores name and code snapshots on purpose, so the issued PDF stays correct after later edits.
- Deleting a `TutorClass` is restricted while certificates exist (`onDelete: Restrict`).
