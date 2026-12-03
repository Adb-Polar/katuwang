# Module 1 — User Management

Registration, login support, anonymous IDs, recovery and verification tokens, and tutor profiles.

Tables: `users`, `tutor_profiles`, `password_reset_tokens`, `verification_tokens`, `recovery_email_tokens`, `recovery_challenges`, `id_counters`.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    User {
        string id PK
        string anonymousId UK
        string firstName
        string lastName
        string email UK
        string password
        int sessionVersion
        string recoveryEmail
        datetime recoveryEmailVerifiedAt
        Role role
        GradeLevel gradeLevel
        string section
        string studentIdNumber
        string adviserTeacherName
        string contactInfo
        boolean consentGiven
        AccountStatus status
        string statusReason
        datetime statusExpiresAt
        datetime emailVerifiedAt
        string image
        boolean profilePictureLocked
        datetime createdAt
    }
    TutorProfile {
        string id PK
        string userId FK, UK
    }
    PasswordResetToken {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
        datetime usedAt
    }
    VerificationToken {
        string id PK
        string userId FK
        string tokenHash UK
        datetime expiresAt
        datetime usedAt
    }
    RecoveryEmailToken {
        string id PK
        string userId FK
        string email
        string tokenHash UK
        datetime expiresAt
        datetime usedAt
    }
    RecoveryChallenge {
        string id PK
        string userId FK
        string tokenHash UK
        string purpose
        string email
        string codeHash
        int attempts
        datetime verifiedAt
        datetime usedAt
        datetime expiresAt
    }
    IdCounter {
        string role PK
        int count
    }

    User ||--o| TutorProfile : "has"
    User ||--o{ PasswordResetToken : "requests"
    User ||--o{ VerificationToken : "receives"
    User ||--o{ RecoveryEmailToken : "receives"
    User ||--o{ RecoveryChallenge : "proves ownership"

    User ||--o{ ClassEnrollment : "enrolls as learner"
    User ||--o{ TopicRequest : "files"
    User ||--o{ Notification : "receives"
    TutorProfile ||--o{ TutorClass : "teaches"
    TutorProfile ||--o{ TopicCertification : "earns"
    TutorProfile ||--o{ AssessmentAttempt : "attempts"
    TutorProfile ||--o{ AssessmentQuestion : "owns (bank)"
```

Notes:

- `IdCounter` is not linked by foreign key. It is incremented atomically by `generateAnonymousId()` to produce `STU-XXXX` / `TUT-XXXX`.
- Peer-facing queries must select only `id` and `anonymousId` (RA 10173 double-blind rule).
- `Notification` and `ClassEnrollment` are shown as cross-module links. Their fields are in modules 6 and 2.
