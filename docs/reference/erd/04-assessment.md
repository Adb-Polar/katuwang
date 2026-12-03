# Module 4 — Assessment

Two separate pieces. Do not conflate them.

- **(a) Tutor qualifying quiz:** tutors pass a per-topic quiz from the admin-authored bank before being `CERTIFIED` to teach that topic.
- **(b) Session tests:** a learner pre-test and post-test per `ClassSession`. The same question set is served twice, with `kind` set to `PRE` or `POST`. The results are diagnostic only.

Tables: `assessment_questions`, `assessment_options`, `assessment_attempts`, `assessment_attempt_items`, `topic_certifications`, `question_requests`, `session_tests`, `session_test_questions`, `session_test_attempts`, `session_test_attempt_items`.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    AssessmentQuestion {
        string id PK
        string subject
        string topic
        string prompt
        string explanation
        boolean active
        QuestionOrigin origin
        string createdById FK
        string ownerTutorProfileId FK
        int version
        QualificationReviewStatus reviewStatus
        QualificationApprovalMethod qualificationApprovalMethod
        string qualificationReviewerId FK
        string previousVersionId FK
        datetime lockedAt
    }
    AssessmentOption {
        string id PK
        string questionId FK
        string text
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
        datetime submittedAt
        int timeLimitMinutes
    }
    AssessmentAttemptItem {
        string id PK
        string attemptId FK
        string questionId FK
        int position
        string selectedOptionId FK
        boolean isCorrect
    }
    TopicCertification {
        string id PK
        string tutorProfileId FK
        string subject
        string topic
        TopicCertificationStatus status
        CertificationApprovalMethod approvalMethod
        string qualifyingAttemptId FK
        datetime certifiedAt
        datetime reviewedAt
    }
    QuestionRequest {
        string id PK
        string tutorProfileId FK
        string subject
        string topic
        QuestionRequestStatus status
        string resolvedById FK
        datetime resolvedAt
    }
    SessionTest {
        string id PK
        string sessionId FK, UK
        string title
        int timeLimitMinutes
        SessionTestStatus status
        datetime publishedAt
        datetime pretestClosedAt
        datetime posttestOpenedAt
        datetime closedAt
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
        int timeLimitMinutes
        datetime submittedAt
    }
    SessionTestAttemptItem {
        string id PK
        string attemptId FK
        string questionId FK
        int position
        string selectedOptionId FK
        boolean isCorrect
    }

    AssessmentQuestion ||--o{ AssessmentOption : "has"
    AssessmentQuestion |o--o{ AssessmentQuestion : "is previous version of"
    AssessmentQuestion ||--o{ AssessmentAttemptItem : "is answered"
    AssessmentOption |o--o{ AssessmentAttemptItem : "is selected in"
    AssessmentAttempt ||--o{ AssessmentAttemptItem : "contains"
    AssessmentAttempt |o--o{ TopicCertification : "qualifies"
    TutorProfile ||--o{ AssessmentAttempt : "attempts"
    TutorProfile ||--o{ TopicCertification : "earns"
    TutorProfile ||--o{ QuestionRequest : "requests"
    TutorProfile |o--o{ AssessmentQuestion : "owns (bank)"
    User ||--o{ AssessmentQuestion : "authors"
    User |o--o{ AssessmentQuestion : "reviews qualification"
    User |o--o{ QuestionRequest : "resolves"

    ClassSession ||--o| SessionTest : "has"
    SessionTest ||--o{ SessionTestQuestion : "uses"
    SessionTest ||--o{ SessionTestAttempt : "is attempted"
    AssessmentQuestion ||--o{ SessionTestQuestion : "is used in"
    SessionTestAttempt ||--o{ SessionTestAttemptItem : "contains"
    AssessmentQuestion ||--o{ SessionTestAttemptItem : "is answered"
    AssessmentOption |o--o{ SessionTestAttemptItem : "is selected in"
    User ||--o{ SessionTestAttempt : "takes"
```

Notes:

- `AssessmentQuestion` is versioned. `(previousVersionId, version)` is unique, so edits create a new row and do not overwrite old ones. Attempts keep the version they were answered against.
- `AssessmentAttempt` is unique per `(tutorProfileId, subject, topic, attemptNo)`.
- `SessionTestAttempt` is unique per `(sessionTestId, learnerId, kind)`, so each learner gets one PRE and one POST.
- `AssessmentAttemptItem` and `SessionTestAttemptItem` have the same shape. They are kept as separate tables so the two assessment types stay independent.
- `subject` and `topic` on `AssessmentQuestion`, `AssessmentAttempt`, `TopicCertification`, and `QuestionRequest` are strings. See the findings in `00-full-erd.md`.
