# Module 7 (shared) — Curriculum Catalog

The DepEd subject and topic catalog used by class creation, topic requests, the question bank and certifications. Not one of the six thesis modules; shared by all of them.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `Subject`, `Topic`  
**Context tables:** none

```mermaid
erDiagram
    Subject {
        string id PK
        string slug UK
        string name UK
        int order
        boolean active
        json gradeLevels "nullable"
        json curriculum "nullable"
        datetime createdAt
        datetime updatedAt
    }
    Topic {
        string id PK
        string subjectId FK
        string name
        int order
        boolean active
        json gradeLevels "nullable"
        json curriculum "nullable"
        datetime createdAt
    }

    Subject ||--o{ Topic : "subjectId"
```

## Notes

- `Topic.subjectId` cascades on delete; topic names are unique per subject (`@@unique([subjectId, name])`).
- **Other tables do not hold FKs to the catalog.** `TutorClass.subject`, `ClassTopic.topic`, `ClassSession.topic`, `TopicRequest.subject`, `TopicRequestTopic.topic`, `AssessmentQuestion.subject/topic`, `AssessmentAttempt.subject/topic`, `TopicCertification.subject/topic`, `QuestionRequest.subject/topic` and `CompletionCertificate.subjectName` store the **name as a string**. Integrity is enforced in application code, so the diagram draws no line from them to `Subject` / `Topic`.
- `gradeLevels` (JSON) null or empty means every grade.
