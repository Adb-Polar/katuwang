# Module 1 — User Management

Registration, sign-in, anonymous IDs, email verification, password and account recovery, profile, account status, in-app notifications and the public contact form.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `User`, `TutorProfile`, `PasswordResetToken`, `VerificationToken`, `RecoveryEmailToken`, `RecoveryChallenge`, `IdCounter`, `Notification`, `ContactMessage`  
**Context tables:** none

```mermaid
erDiagram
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

    User ||--o| TutorProfile : "userId"
    User ||--o{ PasswordResetToken : "userId"
    User ||--o{ VerificationToken : "userId"
    User ||--o{ RecoveryEmailToken : "userId"
    User ||--o{ RecoveryChallenge : "userId"
    User ||--o{ Notification : "userId"
    User |o--o{ ContactMessage : "handledById"
```

## Notes

- A `User` has **zero or one** `TutorProfile` (`userId` is `@unique`). Only `STUDENT_TUTOR` accounts get one.
- All four token/challenge tables cascade-delete with their user.
- `ContactMessage.handledById` is the admin who closed the message; `onDelete: SetNull`. The sender is not linked to an account (they may be logged out or banned), so `name`/`email` are stored as typed.
- `IdCounter` is standalone: one row per role (`TUTOR`, `LEARNER`) holding the last issued `TUT-XXXX` / `STU-XXXX` number. It has no FK.
- `Notification` is written by every module but owned here because it belongs to a user.
