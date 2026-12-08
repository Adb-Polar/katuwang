# Module 3 — Tutor Matching

Learner topic requests (open or directed to one tutor), their requested topics and time slots, an audit history per request, and admin class recommendations. The scoring algorithm (`src/lib/matching.ts`) reads classes, topics and sessions but stores nothing of its own.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `TopicRequest`, `TopicRequestTopic`, `TopicRequestSlot`, `TopicRequestHistory`, `ClassRecommendation`  
**Context tables:** `User`, `TutorProfile`, `TutorClass`, `ClassTopic`, `ClassSession`

```mermaid
erDiagram
    TopicRequest {
        string id PK
        string learnerId FK
        string subject
        GradeLevel gradeLevel
        text note "nullable"
        TopicRequestStatus status
        string fulfilledClassId FK "nullable"
        string directedTutorProfileId FK "nullable"
        datetime createdAt
        datetime updatedAt
        datetime expiresAt
        datetime lastSubmittedAt
    }
    TopicRequestTopic {
        string id PK
        string requestId FK
        string topic
    }
    TopicRequestSlot {
        string id PK
        string requestId FK
        string date "nullable"
        string day
        string startTime
        string endTime
    }
    TopicRequestHistory {
        string id PK
        string requestId FK
        string actorId "nullable, no FK"
        string eventType
        json before "nullable"
        json after
        datetime createdAt
    }
    ClassRecommendation {
        string id PK
        string classId FK
        string learnerId FK
        string adminId FK
        text note "nullable"
        datetime createdAt
        datetime dismissedAt "nullable"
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
    TutorClass {
        string id PK
        string code UK
        string tutorProfileId FK
        string subject
        GradeLevel gradeLevel "nullable"
        int maxStudents
        boolean published
        ClassStatus status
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

    User ||--o| TutorProfile : "userId"
    TutorProfile ||--o{ TutorClass : "tutorProfileId"
    TutorClass ||--o{ ClassTopic : "classId"
    TutorClass ||--o{ ClassSession : "classId"
    User ||--o{ TopicRequest : "learnerId"
    TutorProfile |o--o{ TopicRequest : "directedTutorProfileId"
    TutorClass |o--o{ TopicRequest : "fulfilledClassId"
    TopicRequest ||--o{ TopicRequestTopic : "requestId"
    TopicRequest ||--o{ TopicRequestSlot : "requestId"
    TopicRequest ||--o{ TopicRequestHistory : "requestId"
    TutorClass ||--o{ ClassRecommendation : "classId"
    User ||--o{ ClassRecommendation : "learnerId"
    User ||--o{ ClassRecommendation : "adminId"
```

## Notes

- A request is open to every tutor when `directedTutorProfileId` is null, and directed to one tutor otherwise. `fulfilledClassId` is set once a class satisfies it.
- `TopicRequestHistory.actorId` is a plain column with **no FK**, so history survives the actor being deleted.
- `ClassRecommendation` links two different users (the learner and the issuing admin) to one class; one recommendation per `(classId, learnerId)`.
- Deleting a learner cascades to their requests and recommendations; deleting an admin who issued a recommendation is blocked (default `Restrict`).
