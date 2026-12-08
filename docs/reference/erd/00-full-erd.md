# Katuwang — Full Entity-Relationship Diagram

Hand-drawn from `prisma/schema.prisma` (branch `feat/device-rate-limiting`, 38 tables, 57 foreign keys, 23 enums).
Legend, notation and per-module views: [README.md](README.md).

Every relationship label is the **foreign-key column** on the child table. Cardinality is read straight
from the schema: a required FK gives `||` (exactly one parent), a nullable FK gives `|o` (zero or one
parent), a `@unique` FK gives `o|` on the child side (one-to-one), otherwise `o{` (zero or many).

```mermaid
erDiagram
    %% ───────────── User Management ─────────────
    User {
        string id PK
        string anonymousId UK
        string firstName
        string lastName
        string email UK
        string password
        int sessionVersion
        string recoveryEmail "nullable"
        datetime recoveryEmailVerifiedAt "nullable"
        Role role
        GradeLevel gradeLevel
        string section
        string studentIdNumber "nullable"
        string adviserTeacherName "nullable"
        string contactInfo "nullable"
        boolean consentGiven
        AccountStatus status
        text statusReason "nullable"
        datetime statusUpdatedAt "nullable"
        datetime statusExpiresAt "nullable"
        datetime createdAt
        datetime updatedAt
        datetime emailVerifiedAt "nullable"
        text image "nullable"
        string imageKey "nullable"
        boolean profilePictureLocked
        datetime profilePictureUpdatedAt "nullable"
    }
    TutorProfile {
        string id PK
        string userId FK,UK
    }
    PasswordResetToken {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
        datetime usedAt "nullable"
        datetime createdAt
    }
    VerificationToken {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
        datetime usedAt "nullable"
        datetime createdAt
    }
    RecoveryEmailToken {
        string id PK
        string userId FK
        string email
        string tokenHash UK
        datetime expiresAt
        datetime usedAt "nullable"
        datetime createdAt
    }
    RecoveryChallenge {
        string id PK
        string userId FK
        string tokenHash UK
        string purpose
        string email
        string codeHash "nullable"
        int attempts
        datetime verifiedAt "nullable"
        datetime usedAt "nullable"
        datetime expiresAt
        datetime createdAt
    }
    IdCounter {
        string role PK
        int count
    }
    Notification {
        string id PK
        string userId FK
        string type
        text message
        string link "nullable"
        datetime readAt "nullable"
        datetime createdAt
    }
    ContactMessage {
        string id PK
        string name
        string email
        ContactCategory category
        text message
        ContactMessageStatus status
        string handledById FK "nullable"
        datetime handledAt "nullable"
        datetime createdAt
    }

    %% ───────────── Curriculum Catalog ─────────────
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

    %% ───────────── Session Management ─────────────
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

    %% ───────────── Tutor Matching ─────────────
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

    %% ───────────── Assessment: tutor qualification ─────────────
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

    %% ───────────── Assessment: learner pre/post session tests ─────────────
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

    %% ───────────── Chatbot ─────────────
    ChatbotMiss {
        string id PK
        text message
        Role role
        string userId FK "nullable"
        datetime createdAt
    }

    %% ───────────── Analytics & Administration ─────────────
    AuditLog {
        string id PK
        string adminId FK
        string action
        string targetType
        string targetId
        text reason "nullable"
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
        string adminId "no FK"
        text reason
        bytes backup
        string backupSha256
        json summary
        datetime createdAt
    }

    %% ═════════════ Relationships (label = FK column on the child) ═════════════
    %% User Management
    User ||--o| TutorProfile : "userId"
    User ||--o{ PasswordResetToken : "userId"
    User ||--o{ VerificationToken : "userId"
    User ||--o{ RecoveryEmailToken : "userId"
    User ||--o{ RecoveryChallenge : "userId"
    User ||--o{ Notification : "userId"
    User |o--o{ ContactMessage : "handledById"

    %% Curriculum Catalog
    Subject ||--o{ Topic : "subjectId"

    %% Session Management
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

    %% Tutor Matching
    User ||--o{ TopicRequest : "learnerId"
    TutorProfile |o--o{ TopicRequest : "directedTutorProfileId"
    TutorClass |o--o{ TopicRequest : "fulfilledClassId"
    TopicRequest ||--o{ TopicRequestTopic : "requestId"
    TopicRequest ||--o{ TopicRequestSlot : "requestId"
    TopicRequest ||--o{ TopicRequestHistory : "requestId"
    TutorClass ||--o{ ClassRecommendation : "classId"
    User ||--o{ ClassRecommendation : "learnerId"
    User ||--o{ ClassRecommendation : "adminId"

    %% Assessment: tutor qualification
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

    %% Assessment: learner pre/post session tests
    ClassSession ||--o| SessionTest : "sessionId"
    SessionTest ||--o{ SessionTestQuestion : "sessionTestId"
    AssessmentQuestion ||--o{ SessionTestQuestion : "questionId"
    SessionTest ||--o{ SessionTestAttempt : "sessionTestId"
    User ||--o{ SessionTestAttempt : "learnerId"
    SessionTestAttempt ||--o{ SessionTestAttemptItem : "attemptId"
    AssessmentQuestion ||--o{ SessionTestAttemptItem : "questionId"
    AssessmentOption |o--o{ SessionTestAttemptItem : "selectedOptionId"

    %% Chatbot
    User |o--o{ ChatbotMiss : "userId"

    %% Analytics & Administration
    User ||--o{ AuditLog : "adminId"
```
