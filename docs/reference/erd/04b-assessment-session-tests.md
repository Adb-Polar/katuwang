# Module 4b — Assessment: Learner Pre/Post Session Tests

One diagnostic test per class session, served twice (`kind = PRE | POST`) to each enrolled learner. Questions are reused from `AssessmentQuestion`.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `SessionTest`, `SessionTestQuestion`, `SessionTestAttempt`, `SessionTestAttemptItem`  
**Context tables:** `User`, `TutorClass`, `ClassSession`, `AssessmentQuestion`, `AssessmentOption`

```mermaid
erDiagram
    SessionTest {
        string id PK
        string sessionId FK,UK
        string title
        text instructions "nullable"
        int timeLimitMinutes "nullable"
        SessionTestStatus status
        datetime publishedAt "nullable"
        datetime pretestClosedAt "nullable"
        datetime posttestOpenedAt "nullable"
        datetime closedAt "nullable"
        datetime createdAt
        datetime updatedAt
    }
    SessionTestQuestion {
        string id PK
        string sessionTestId FK
        string questionId FK
        int position
    }
    SessionTestAttempt {
        string id PK
        string sessionTestId FK
        string learnerId FK
        SessionTestKind kind
        SessionTestAttemptStatus status
        int totalQuestions
        int correctCount
        int scorePercent
        datetime startedAt
        datetime submittedAt "nullable"
        int timeLimitMinutes "nullable"
    }
    SessionTestAttemptItem {
        string id PK
        string attemptId FK
        string questionId FK
        int position
        string selectedOptionId FK "nullable"
        boolean isCorrect "nullable"
    }
    User {
        string id PK
        string anonymousId UK
        Role role
        GradeLevel gradeLevel
        AccountStatus status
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
    ClassSession {
        string id PK
        string classId FK
        string topic
        datetime scheduledAt
        int duration
        SessionStatus status
    }
    AssessmentQuestion {
        string id PK
        string subject
        string topic
        text prompt
        boolean active
        QuestionOrigin origin
    }
    AssessmentOption {
        string id PK
        string questionId FK
        text text
        boolean isCorrect
        int position
    }

    TutorClass ||--o{ ClassSession : "classId"
    ClassSession ||--o| SessionTest : "sessionId"
    SessionTest ||--o{ SessionTestQuestion : "sessionTestId"
    AssessmentQuestion ||--o{ SessionTestQuestion : "questionId"
    AssessmentQuestion ||--o{ AssessmentOption : "questionId"
    SessionTest ||--o{ SessionTestAttempt : "sessionTestId"
    User ||--o{ SessionTestAttempt : "learnerId"
    SessionTestAttempt ||--o{ SessionTestAttemptItem : "attemptId"
    AssessmentQuestion ||--o{ SessionTestAttemptItem : "questionId"
    AssessmentOption |o--o{ SessionTestAttemptItem : "selectedOptionId"
```

## Notes

- A `ClassSession` has **zero or one** `SessionTest` (`sessionId` is `@unique`, `onDelete: Restrict`).
- `SessionTestQuestion` resolves the many-to-many between a test and bank questions; unique per `(sessionTestId, position)` and `(sessionTestId, questionId)`.
- A learner has at most one PRE and one POST attempt per test: `@@unique([sessionTestId, learnerId, kind])`.
- Not to be confused with module 4a: these attempts belong to learners, have no pass mark, and never lead to certification.
