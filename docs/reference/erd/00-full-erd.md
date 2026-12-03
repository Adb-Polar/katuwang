# Katuwang — Full ERD

Source: `prisma/schema.prisma` on branch `feat/device-rate-limiting` (commit `eb4ba65`). 38 tables. This diagram shows relationships only; field-level detail is in the per-module files.

Module files:

- [01 — User Management](01-user-management.md)
- [02 — Session Management](02-session-management.md)
- [03 — Tutor Matching](03-tutor-matching.md)
- [04 — Assessment](04-assessment.md)
- [05 — Chatbot Assistant](05-chatbot-assistant.md)
- [06 — Analytics, Moderation & Platform Admin](06-analytics-moderation-admin.md)

Notes:

- Table names are the `@@map` values in the schema (e.g. `User` maps to `users`). Diagrams use Prisma model names.
- `Subject` and `Topic` are catalog tables, but most tables store the subject or topic as a plain string (`subject`, `topic`) with no foreign key. See the findings at the end of this file.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    User ||--o| TutorProfile : "has"
    User ||--o{ PasswordResetToken : "requests"
    User ||--o{ VerificationToken : "receives"
    User ||--o{ RecoveryEmailToken : "receives"
    User ||--o{ RecoveryChallenge : "proves ownership"
    User ||--o{ Notification : "receives"
    User ||--o{ AuditLog : "acts as admin"
    User ||--o{ ClassEnrollment : "enrolls as learner"
    User ||--o{ ClassRecommendation : "issues as admin"
    User ||--o{ ClassRecommendation : "receives as learner"
    User ||--o{ TopicRequest : "files"
    User ||--o{ SessionTestAttempt : "takes"
    User ||--o{ CompletionCertificate : "is learner on"
    User ||--o{ CompletionCertificate : "is tutor on"
    User ||--o{ AssessmentQuestion : "authors"
    User |o--o{ AssessmentQuestion : "reviews qualification"
    User |o--o{ QuestionRequest : "resolves"
    User |o--o{ ClassAppeal : "reviews"
    User ||--o{ Report : "files"
    User ||--o{ Report : "is reported (learner)"
    User |o--o{ Report : "reviews"
    User |o--o{ ContactMessage : "handles"
    User |o--o{ ChatbotMiss : "sends"

    TutorProfile ||--o{ TutorClass : "teaches"
    TutorProfile ||--o{ TopicCertification : "earns"
    TutorProfile ||--o{ AssessmentAttempt : "attempts"
    TutorProfile ||--o{ AssessmentQuestion : "owns (bank)"
    TutorProfile ||--o{ QuestionRequest : "requests"
    TutorProfile ||--o{ ClassAppeal : "appeals"
    TutorProfile ||--o{ Report : "is reported"
    TutorProfile ||--o{ TopicRequest : "is directed"

    Subject ||--o{ Topic : "contains"

    TutorClass ||--o{ ClassTopic : "covers"
    TutorClass ||--o{ ClassSession : "schedules"
    TutorClass ||--o{ ClassEnrollment : "has"
    TutorClass ||--o{ ClassRecommendation : "is recommended"
    TutorClass ||--o{ ClassAppeal : "is appealed"
    TutorClass ||--o{ Report : "is reported"
    TutorClass ||--o{ CompletionCertificate : "issues"
    TutorClass |o--o{ TopicRequest : "fulfills"

    ClassSession ||--o| SessionTest : "has"

    SessionTest ||--o{ SessionTestQuestion : "uses"
    SessionTest ||--o{ SessionTestAttempt : "is attempted"

    AssessmentQuestion ||--o{ AssessmentOption : "has"
    AssessmentQuestion ||--o{ AssessmentAttemptItem : "is answered"
    AssessmentQuestion ||--o{ SessionTestQuestion : "is used in"
    AssessmentQuestion ||--o{ SessionTestAttemptItem : "is answered"
    AssessmentQuestion |o--o{ AssessmentQuestion : "is previous version of"

    AssessmentOption |o--o{ AssessmentAttemptItem : "is selected in"
    AssessmentOption |o--o{ SessionTestAttemptItem : "is selected in"

    AssessmentAttempt ||--o{ AssessmentAttemptItem : "contains"
    AssessmentAttempt |o--o{ TopicCertification : "qualifies"

    SessionTestAttempt ||--o{ SessionTestAttemptItem : "contains"

    TopicRequest ||--o{ TopicRequestTopic : "lists"
    TopicRequest ||--o{ TopicRequestSlot : "offers"
    TopicRequest ||--o{ TopicRequestHistory : "logs"

    Report ||--o{ ReportViolation : "cites"

    IdCounter {
        string role PK
        int count
    }
    PlatformSetting {
        string key PK
    }
    SeedDataRebuild {
        string id PK
    }
```

## Findings (3NF and data-model notes)

1. `subject` and `topic` are plain strings in `TutorClass`, `ClassTopic`, `TopicRequest`, `TopicRequestTopic`, `TopicCertification`, `AssessmentQuestion`, `AssessmentAttempt`, `QuestionRequest`, and `TopicRequestSlot`/`TopicRequestTopic`. They are not foreign keys to `Subject` or `Topic`. Renaming a catalog entry does not update these rows. This is a transitive/duplicated-dependency issue against the 3NF rule in `CLAUDE.md`.
2. `TopicRequest.subject` and `TopicRequestTopic.topic` repeat the same catalog values as `Subject.name` and `Topic.name`, with no enforced link.
3. `CompletionCertificate` stores `learnerName`, `tutorName`, `subjectName`, and `classCode` on purpose. These are issued snapshots and are not normalization errors.
4. `ClassSession.topic` is a string that should refer to `ClassTopic` or `Topic`.
5. `SessionTestAttempt.totalQuestions` and `correctCount` are derived values. They are kept for reporting and are not 3NF violations as long as they are maintained in the same transaction.
