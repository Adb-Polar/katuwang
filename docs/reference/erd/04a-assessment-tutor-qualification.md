# Module 4a — Assessment: Tutor Qualification

The question bank, the per-topic qualifying quiz a tutor takes, and the topic certification it leads to. Tutors can also ask admins for more questions on a topic.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `AssessmentQuestion`, `AssessmentOption`, `AssessmentAttempt`, `AssessmentAttemptItem`, `TopicCertification`, `QuestionRequest`  
**Context tables:** `User`, `TutorProfile`

```mermaid
erDiagram
    AssessmentQuestion {
        string id PK
        string subject
        string topic
        text prompt
        text explanation "nullable"
        boolean active
        QuestionOrigin origin
        string createdById FK
        string ownerTutorProfileId FK "nullable"
        datetime lockedAt "nullable"
        int version
        QualificationReviewStatus reviewStatus
        QualificationApprovalMethod qualificationApprovalMethod "nullable"
        datetime qualificationReviewedAt "nullable"
        string qualificationReviewerId FK "nullable"
        text qualificationCompetency "nullable"
        text qualificationEvidence "nullable"
        text qualificationReviewerCredentials "nullable"
        string previousVersionId FK "nullable"
        datetime createdAt
        datetime updatedAt
    }
    AssessmentOption {
        string id PK
        string questionId FK
        text text
        boolean isCorrect
        int position
    }
    AssessmentAttempt {
        string id PK
        string tutorProfileId FK
        string subject
        string topic
        int attemptNo
        AssessmentAttemptStatus status
        boolean certificationEligible
        int questionCount
        int correctCount
        int scorePercent
        int passPercent
        datetime startedAt
        datetime submittedAt "nullable"
        int timeLimitMinutes "nullable"
    }
    AssessmentAttemptItem {
        string id PK
        string attemptId FK
        string questionId FK
        int position
        string selectedOptionId FK "nullable"
        boolean isCorrect "nullable"
    }
    TopicCertification {
        string id PK
        string tutorProfileId FK
        string subject
        string topic
        TopicCertificationStatus status
        datetime requestedAt
        datetime certifiedAt "nullable"
        datetime reviewedAt "nullable"
        text reviewNote "nullable"
        CertificationApprovalMethod approvalMethod "nullable"
        text approvalEvidence "nullable"
        string qualifyingAttemptId FK "nullable"
    }
    QuestionRequest {
        string id PK
        string tutorProfileId FK
        string subject
        string topic
        text note "nullable"
        QuestionRequestStatus status
        string resolvedById FK "nullable"
        datetime resolvedAt "nullable"
        text resolutionNote "nullable"
        datetime createdAt
        datetime updatedAt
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
    User ||--o{ AssessmentQuestion : "createdById"
    TutorProfile |o--o{ AssessmentQuestion : "ownerTutorProfileId"
    User |o--o{ AssessmentQuestion : "qualificationReviewerId"
    AssessmentQuestion |o--o{ AssessmentQuestion : "previousVersionId"
    AssessmentQuestion ||--o{ AssessmentOption : "questionId"
    TutorProfile ||--o{ AssessmentAttempt : "tutorProfileId"
    AssessmentAttempt ||--o{ AssessmentAttemptItem : "attemptId"
    AssessmentQuestion ||--o{ AssessmentAttemptItem : "questionId"
    AssessmentOption |o--o{ AssessmentAttemptItem : "selectedOptionId"
    TutorProfile ||--o{ TopicCertification : "tutorProfileId"
    AssessmentAttempt |o--o{ TopicCertification : "qualifyingAttemptId"
    TutorProfile ||--o{ QuestionRequest : "tutorProfileId"
    User |o--o{ QuestionRequest : "resolvedById"
```

## Notes

- `AssessmentQuestion.previousVersionId` is a self-reference: editing a locked question creates a new row that points at the one it replaces (`Restrict`, so history can't be deleted). `@@unique([previousVersionId, version])`.
- `ownerTutorProfileId` is null for bank questions (`origin = BANK`) and set for a tutor's own questions (`origin = TUTOR`, used in session tests).
- `AssessmentAttemptItem` freezes which questions an attempt drew; the chosen option is nullable until answered. One row per `(attemptId, position)` and per `(attemptId, questionId)`.
- `TopicCertification.qualifyingAttemptId` is null for manual approvals (`approvalMethod = MANUAL`). One certification per `(tutorProfileId, subject, topic)`; one request per `(tutorProfileId, subject, topic)` in `QuestionRequest`.
