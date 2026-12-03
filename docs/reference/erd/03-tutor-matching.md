# Module 3 — Tutor Matching

A weighted scoring algorithm ranks classes for a learner. When nothing scores well, the learner files a topic request. Admins can recommend classes to learners.

Tables: `topic_requests`, `topic_request_topics`, `topic_request_slots`, `topic_request_history`, `class_recommendations`.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    TopicRequest {
        string id PK
        string learnerId FK
        string subject
        GradeLevel gradeLevel
        string note
        TopicRequestStatus status
        string fulfilledClassId FK
        string directedTutorProfileId FK
        datetime expiresAt
        datetime lastSubmittedAt
        datetime createdAt
    }
    TopicRequestTopic {
        string id PK
        string requestId FK
        string topic
    }
    TopicRequestSlot {
        string id PK
        string requestId FK
        string date
        string day
        string startTime
        string endTime
    }
    TopicRequestHistory {
        string id PK
        string requestId FK
        string actorId
        string eventType
        json before
        json after
        datetime createdAt
    }
    ClassRecommendation {
        string id PK
        string classId FK
        string learnerId FK
        string adminId FK
        string note
        datetime createdAt
        datetime dismissedAt
    }

    TopicRequest ||--o{ TopicRequestTopic : "lists"
    TopicRequest ||--o{ TopicRequestSlot : "offers"
    TopicRequest ||--o{ TopicRequestHistory : "logs"
    User ||--o{ TopicRequest : "files"
    TutorProfile |o--o{ TopicRequest : "is directed"
    TutorClass |o--o{ TopicRequest : "fulfills"
    TutorClass ||--o{ ClassRecommendation : "is recommended"
    User ||--o{ ClassRecommendation : "receives as learner"
    User ||--o{ ClassRecommendation : "issues as admin"
```

Notes:

- `TopicRequestHistory` is an append-only event log. `before` and `after` are JSON snapshots.
- `TopicRequestSlot.date` is an optional `YYYY-MM-DD` in Asia/Manila time.
- `ClassRecommendation` is unique per `(classId, learnerId)`.
