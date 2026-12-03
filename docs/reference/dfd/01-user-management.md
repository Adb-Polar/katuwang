# Module 1 — User Management: DFD (Level 0 to Level 3)

Covers registration, sign-in, email verification, password reset, recovery email, profile and avatar, tutor application review, and account status moderation.

Sources: `src/app/api/{register,auth,user,account,tutor/profile,learner/profile,admin/registrations,admin/users}`, `src/lib/{registration,auth,password,passwordReset,emailVerification,recovery,recoveryEmail,idGenerator,changePassword,uploadthing}.ts`.

## Level 0 — Context

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    MAIL[SMTP mail server]
    UP[UploadThing storage]

    P0((0 User management))

    L -- "registration, sign-in, reset, profile, avatar" --> P0
    P0 -- "session, account status, tokens sent" --> L
    T -- "tutor application, profile" --> P0
    P0 -- "application status" --> T
    A -- "approve, decline, suspend, ban" --> P0
    P0 -- "pending applications, audit entry" --> A
    P0 -- "verification and reset emails" --> MAIL
    P0 -- "avatar upload" --> UP
    UP -- "image URL" --> P0
```

## Level 1 — Processes and stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]
    MAIL[SMTP mail server]
    UP[UploadThing storage]

    P1(["1.0 Register and verify"])
    P2(["1.1 Sign in and session"])
    P3(["1.2 Reset password and recover email"])
    P4(["1.3 Manage profile and avatar"])
    P5(["1.4 Review applications"])
    P6(["1.5 Moderate account status"])

    D1[("D1 users, tutor_profiles")]
    D2[("D2 verification_tokens, password_reset_tokens, recovery_email_tokens, recovery_challenges")]
    D3[("D3 id_counters")]
    D4[("D4 audit_logs")]

    L --> P1 & P2 & P3 & P4
    T --> P1 & P2 & P3 & P4
    A --> P5 & P6 & P2
    P1 <--> D1
    P1 <--> D3
    P1 --> D2
    P2 <--> D1
    P3 <--> D1
    P3 <--> D2
    P4 <--> D1
    P5 <--> D1
    P6 <--> D1
    P6 --> D4
    P1 & P3 --> MAIL
    P4 <--> UP
    P2 --> L
    P5 -- "pending list" --> A
```

## Level 2 — Detail of each process

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    U[User]
    MAIL[SMTP mail server]

    subgraph P1 [1.0 Register and verify]
      direction TB
      P11(["1.1 Validate form (Zod)"])
      P12(["1.2 Allocate anonymous ID"])
      P13(["1.3 Hash password, create user"])
      P14(["1.4 Issue verification code"])
      P15(["1.5 Verify code, set emailVerifiedAt"])
    end
    subgraph P3 [1.2 Reset and recover]
      direction TB
      P31(["1.6 Issue reset token (hashed)"])
      P32(["1.7 Validate token, set new password"])
      P33(["1.8 Recovery email challenge"])
    end

    D1[("users")]
    D2[("verification_tokens")]
    D3[("id_counters")]
    D4[("password_reset_tokens")]
    D5[("recovery_challenges, recovery_email_tokens")]

    U --> P11 --> P12 --> P13
    P12 <--> D3
    P13 --> D1
    P13 --> P14 --> D2
    P14 --> MAIL
    U --> P15 --> D2
    P15 --> D1
    U --> P31 --> D4
    P31 --> MAIL
    U --> P32 --> D4
    P32 --> D1
    U --> P33 --> D5
    P33 --> MAIL
```

## Level 3 — Password reset (1.2 in detail)

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    U[User]
    MAIL[SMTP mail server]
    DB[("users, password_reset_tokens")]

    S1(["3.1 Look up account by email (no enumeration in response)"])
    S2(["3.2 Generate token, store SHA-256 hash, expiry"])
    S3(["3.3 Send reset link"])
    S4(["3.4 Validate token: hash match, not expired, not used"])
    S5(["3.5 Hash new password, bump sessionVersion"])
    S6(["3.6 Mark token used"])

    U -- "email" --> S1 --> DB
    S1 --> S2 --> DB
    S2 --> S3 --> MAIL --> U
    U -- "token + new password" --> S4 --> DB
    S4 --> S5 --> DB
    S5 --> S6 --> DB
```
