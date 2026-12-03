# DFD — Module 1: Manage Users & Accounts

Module 1.0 covers the whole account lifecycle. It handles self-registration (`register`), sign-in and the
per-request session check (`auth/[...nextauth]`, `src/lib/auth.ts`, `src/lib/serverSession.ts`), email
verification and password recovery (`auth/verify-email`, `auth/resend-verification`,
`auth/forgot-password`, `auth/recovery`, `auth/reset-password*`), and self-service profile work
(`{learner,tutor,admin}/profile*`, `user/profile-picture`, `uploadthing`, `user/recovery-email*`,
`account`). It also covers admin review and moderation of accounts (`admin/registrations*`,
`admin/users*`, `admin/admins*`), the notification bell (`notifications*`) and the public contact
form with its admin inbox (`contact`, `admin/contact-messages*`). Notation, externals and stores:
[README.md](README.md). Parent diagram: [01-level1-system.md](01-level1-system.md).

## Level 2 — 1.0 Manage Users & Accounts

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E6["E6 File Storage (UploadThing)"]:::ext

    P1_1("1.1<br/>Register Account"):::proc
    P1_2("1.2<br/>Authenticate User"):::proc
    P1_3("1.3<br/>Verify Email &<br/>Recover Account"):::proc
    P1_4("1.4<br/>Manage Own Profile"):::proc
    P1_5("1.5<br/>Review Registrations &<br/>Moderate Accounts"):::proc
    P1_6("1.6<br/>Deliver Notifications"):::proc
    P1_7("1.7<br/>Handle Contact Messages"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D3[("D3 Notifications")]:::store
    D4[("D4 Contact Messages")]:::store
    D6[("D6 Classes")]:::store
    D9[("D9 Completion Certificates")]:::store
    D10[("D10 Class Appeals")]:::store
    D11[("D11 Abuse Reports")]:::store
    D12[("D12 Topic Requests")]:::store
    D13[("D13 Class Recommendations")]:::store
    D14[("D14 Question Bank")]:::store
    D17[("D17 Question Requests")]:::store
    D20[("D20 Chatbot Misses")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    %% 1.1 Register Account
    E1 -->|"registration form"| P1_1
    P1_1 -->|"anonymous ID, next step"| E1
    P1_1 -->|"verification code"| E5
    D22 -->|"registration switches,<br/>email domains"| P1_1
    D1 -->|"existing emails, ID counter"| P1_1
    P1_1 -->|"new user, tutor profile,<br/>next ID count"| D1
    P1_1 -->|"verification token"| D2
    D24 -->|"limit windows"| P1_1
    P1_1 -->|"hit counts"| D24

    %% 1.2 Authenticate User
    E1 -->|"email, password"| P1_2
    P1_2 -->|"session token or<br/>sign-in error"| E1
    E2 -->|"session token"| P1_2
    E3 -->|"session token"| P1_2
    E4 -->|"session token"| P1_2
    P1_2 -->|"refreshed session"| E2
    P1_2 -->|"refreshed session"| E3
    P1_2 -->|"refreshed session"| E4
    D1 -->|"password hash, status,<br/>role, session version"| P1_2
    P1_2 -->|"lifted expired suspension"| D1
    D2 -->|"verification token exists"| P1_2
    D22 -->|"verification switch"| P1_2
    D24 -->|"sign-in windows"| P1_2
    P1_2 -->|"failed sign-in hits"| D24
    P1_2 -->|"active session"| P1_4
    P1_2 -->|"active admin session"| P1_5
    P1_2 -->|"active session"| P1_6
    P1_2 -->|"active admin session"| P1_7

    %% 1.3 Verify Email & Recover Account
    E1 -->|"email code, recovery request,<br/>recovery code, new password"| P1_3
    P1_3 -->|"verify and reset results,<br/>recovery cookies"| E1
    P1_3 -->|"verification code,<br/>recovery code"| E5
    D1 -->|"account email, status,<br/>recovery email"| P1_3
    P1_3 -->|"email verified,<br/>new password hash"| D1
    D2 -->|"token and challenge hashes"| P1_3
    P1_3 -->|"issued, used, revoked<br/>tokens and challenges"| D2
    D24 -->|"limit windows"| P1_3
    P1_3 -->|"hit counts"| D24

    %% 1.4 Manage Own Profile
    E2 -->|"profile edits, password,<br/>picture, recovery email,<br/>account deletion"| P1_4
    P1_4 -->|"updated profile"| E2
    E3 -->|"profile edits, password,<br/>picture, recovery email,<br/>account deletion"| P1_4
    P1_4 -->|"updated profile"| E3
    E4 -->|"password, picture,<br/>recovery email"| P1_4
    P1_4 -->|"updated profile"| E4
    E6 -->|"uploaded picture URL and key"| P1_4
    P1_4 -->|"sanitised image,<br/>delete picture request"| E6
    P1_4 -->|"recovery email code"| E5
    D1 -->|"own account record"| P1_4
    P1_4 -->|"updated or deleted account"| D1
    D2 -->|"recovery email token"| P1_4
    P1_4 -->|"recovery email token,<br/>revoked challenges"| D2
    D6 -->|"tutor's classes"| P1_4
    D9 -->|"certificate counts"| P1_4
    D14 -->|"authored question count"| P1_4
    P1_4 -->|"reviewer cleared"| D10
    P1_4 -->|"reviewer cleared"| D11
    P1_4 -->|"tutor and class links cleared"| D12
    P1_4 -->|"admin's recommendations deleted"| D13
    P1_4 -->|"resolver cleared"| D17
    P1_4 -->|"user link cleared"| D20
    P1_4 -->|"own admin entries deleted"| D21
    D24 -->|"limit windows"| P1_4
    P1_4 -->|"hit counts"| D24

    %% 1.5 Review Registrations & Moderate Accounts
    E4 -->|"registration decisions, status changes,<br/>picture actions, admin accounts"| P1_5
    P1_5 -->|"registration queue,<br/>user and admin lists"| E4
    P1_5 -->|"admin set-up link"| E5
    P1_5 -->|"delete picture request"| E6
    D1 -->|"account records"| P1_5
    P1_5 -->|"status, picture lock,<br/>new admin, ID count"| D1
    P1_5 -->|"admin activation token"| D2
    P1_5 -->|"approval and picture notices"| D3
    P1_5 -->|"moderation entries"| D21
    D22 -->|"email domains"| P1_5

    %% 1.6 Deliver Notifications
    E2 -->|"notification reads"| P1_6
    P1_6 -->|"notifications, unread count"| E2
    E3 -->|"notification reads"| P1_6
    P1_6 -->|"notifications, unread count"| E3
    E4 -->|"notification reads"| P1_6
    P1_6 -->|"notifications, unread count"| E4
    D3 -->|"user notifications"| P1_6
    P1_6 -->|"read marks"| D3

    %% 1.7 Handle Contact Messages
    E1 -->|"contact message"| P1_7
    P1_7 -->|"receipt"| E1
    E4 -->|"handled or reopened"| P1_7
    P1_7 -->|"contact inbox"| E4
    D1 -->|"active admin IDs"| P1_7
    D4 -->|"contact messages"| P1_7
    P1_7 -->|"new and handled messages"| D4
    P1_7 -->|"new message alerts"| D3
    P1_7 -->|"moderation entries"| D21
    D24 -->|"limit windows"| P1_7
    P1_7 -->|"hit counts"| D24
```

| Process | What it does | Routes (METHOD path) |
|---|---|---|
| 1.1 Register Account | Checks the registration settings and email domain, rejects duplicate emails, creates the user (plus a tutor profile for tutors) with a sequential `STU-`/`TUT-` ID, and emails a verification code when verification is required | `POST /api/register` |
| 1.2 Authenticate User | Throttles failed sign-ins, checks the password and account status, and issues the 8-hour JWT. On every protected request it re-reads role, status and session version from D1 | `GET,POST /api/auth/[...nextauth]` (`src/lib/auth.ts`), every protected route via `getActiveServerSession` (`src/lib/serverSession.ts`) |
| 1.3 Verify Email & Recover Account | Confirms the 6-digit email code and re-sends it. Recovery runs as: 8-digit code, then a reset cookie, then a new password. Also completes an admin's first-password activation link | `POST /api/auth/verify-email`, `POST /api/auth/resend-verification`, `POST /api/auth/forgot-password`, `POST /api/auth/recovery`, `POST /api/auth/reset-password/validate`, `POST /api/auth/reset-password` |
| 1.4 Manage Own Profile | Lets users edit contact, section, grade and recovery email, change their password, set or remove their picture, verify a recovery email, and delete their own learner/tutor account | `PATCH /api/learner/profile`, `PATCH /api/tutor/profile`, `POST /api/learner/profile/password`, `POST /api/tutor/profile/password`, `POST /api/admin/profile/password`, `GET,DELETE /api/user/profile-picture`, `GET,POST /api/uploadthing` (`profilePicture`), `GET,PATCH,POST /api/user/recovery-email`, `POST /api/user/recovery-email/verify`, `DELETE /api/account` |
| 1.5 Review Registrations & Moderate Accounts | Lists pending and active accounts, approves or declines registrations, suspends, bans or reactivates learners and tutors, moderates profile pictures. A super admin also creates and suspends admin accounts | `GET /api/admin/registrations`, `PATCH /api/admin/registrations/[userId]`, `GET /api/admin/users`, `PATCH /api/admin/users/[userId]`, `POST /api/admin/users/[userId]/avatar-action`, `GET,POST /api/admin/admins`, `GET,PATCH /api/admin/admins/[adminId]` |
| 1.6 Deliver Notifications | Returns the caller's newest notifications with an unread count, and marks some or all of them read | `GET /api/notifications`, `POST /api/notifications/read` |
| 1.7 Handle Contact Messages | Stores a public contact-form message and alerts every active admin; lets admins list the inbox and mark messages handled or reopen them | `POST /api/contact`, `GET /api/admin/contact-messages`, `PATCH /api/admin/contact-messages/[messageId]` |

## Level 3 — 1.1 Register Account

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E5["E5 Email Service"]:::ext

    P1_1_1("1.1.1<br/>Check Registration Gate"):::proc
    P1_1_2("1.1.2<br/>Validate Applicant Details"):::proc
    P1_1_3("1.1.3<br/>Create Account"):::proc
    P1_1_4("1.1.4<br/>Send Verification Code"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    E1 -->|"registration form"| P1_1_1
    D24 -->|"device and IP windows"| P1_1_1
    P1_1_1 -->|"hit counts"| D24
    D22 -->|"registration open, approval,<br/>verification switches"| P1_1_1
    P1_1_1 -->|"closed or throttled"| E1
    P1_1_1 -->|"form, approval and<br/>verification flags"| P1_1_2
    D22 -->|"allowed email domains"| P1_1_2
    D1 -->|"existing email"| P1_1_2
    P1_1_2 -->|"field errors, duplicate email"| E1
    P1_1_2 -->|"validated applicant"| P1_1_3
    D1 -->|"ID counter"| P1_1_3
    P1_1_3 -->|"next ID count, user,<br/>tutor profile"| D1
    P1_1_3 -->|"verification token hash"| D2
    P1_1_3 -->|"raw code, anonymous ID"| P1_1_4
    P1_1_4 -->|"verification code"| E5
    P1_1_4 -->|"anonymous ID, next step"| E1
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.1.1 Check Registration Gate | Device and IP rate limit, then `registrationOpen` (403 if closed). Reads `requireRegistrationApproval` and `requireEmailVerification` (or the `REQUIRE_SIGNUP_EMAIL_VERIFICATION` env flag) | `src/app/api/register/route.ts:POST`, `src/lib/rateLimit.ts:limitOr429` |
| 1.1.2 Validate Applicant Details | Runs the Zod `registerSchema`, checks the allowed email domains and the PH-mobile contact number, and rejects an email that already exists (409) | `src/app/api/register/route.ts:POST`, `src/lib/registration.ts:registerAccount` (duplicate check) |
| 1.1.3 Create Account | Atomically increments `IdCounter` for a `STU-`/`TUT-` ID and hashes the password. In one transaction it creates the `User`, an empty `TutorProfile` for tutors, and a `VerificationToken` (salted HMAC of the 6-digit code, 10 min). Status is `PENDING` when approval is required | `src/lib/registration.ts:registerAccount`, `src/lib/idGenerator.ts:generateAnonymousId`, `src/lib/emailVerification.ts` |
| 1.1.4 Send Verification Code | Emails the code. A mail failure does not undo the registration. Returns the anonymous ID and whether verification or approval comes next | `src/app/api/register/route.ts:POST`, `src/lib/mail.ts:sendMail` |

## Level 3 — 1.2 Authenticate User

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P1_2_1("1.2.1<br/>Throttle Sign-in Attempts"):::proc
    P1_2_2("1.2.2<br/>Check Credentials"):::proc
    P1_2_3("1.2.3<br/>Check Account Status"):::proc
    P1_2_4("1.2.4<br/>Issue Session Token"):::proc
    P1_2_5("1.2.5<br/>Check Active Session"):::proc

    P1_4("1.4<br/>Manage Own Profile"):::proc
    P1_5("1.5<br/>Review Registrations &<br/>Moderate Accounts"):::proc
    P1_6("1.6<br/>Deliver Notifications"):::proc
    P1_7("1.7<br/>Handle Contact Messages"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    E1 -->|"email, password"| P1_2_1
    D24 -->|"device+email and IP windows"| P1_2_1
    P1_2_1 -->|"too many attempts"| E1
    P1_2_1 -->|"credentials"| P1_2_2
    D1 -->|"user, password hash"| P1_2_2
    P1_2_2 -->|"failed attempt"| P1_2_1
    P1_2_1 -->|"failed sign-in hit"| D24
    P1_2_2 -->|"email not found,<br/>incorrect password"| E1
    P1_2_2 -->|"matched user"| P1_2_3
    P1_2_3 -->|"expired suspension lifted"| D1
    D22 -->|"verification switch"| P1_2_3
    D2 -->|"verification token exists"| P1_2_3
    P1_2_3 -->|"suspended, banned, unverified,<br/>pending, declined"| E1
    P1_2_3 -->|"active user"| P1_2_4
    P1_2_4 -->|"JWT session token"| E1

    E2 -->|"session token"| P1_2_5
    E3 -->|"session token"| P1_2_5
    E4 -->|"session token"| P1_2_5
    D1 -->|"role, status,<br/>session version"| P1_2_5
    P1_2_5 -->|"refreshed session"| E2
    P1_2_5 -->|"refreshed session"| E3
    P1_2_5 -->|"refreshed session"| E4
    P1_2_5 -->|"active session"| P1_4
    P1_2_5 -->|"active admin session"| P1_5
    P1_2_5 -->|"active session"| P1_6
    P1_2_5 -->|"active admin session"| P1_7
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.2.1 Throttle Sign-in Attempts | Two buckets: device+email (`LOGIN_DEVICE`) and the whole IP (`LOGIN_IP`). `peekLimits` blocks without counting; `checkLimits` counts only failed attempts, so successful sign-ins never lock anyone out | `src/lib/auth.ts:loginLimitBuckets`, `authorize` (lines 59, 70, 80), `src/lib/rateLimit.ts:peekLimits/checkLimits` |
| 1.2.2 Check Credentials | Finds the user by email and checks the password with bcrypt through the bounded `password` queue. A missing account is checked against a dummy hash so its timing matches a wrong password | `src/lib/auth.ts:authorize`, `checkPassword` |
| 1.2.3 Check Account Status | Lifts a suspension whose `statusExpiresAt` has passed, then rejects in this order: suspended, banned, unverified, pending, declined. Unverified is enforced by the `requireEmailVerification` setting, or by the env flag when a token exists. Pending and declined return sentinels the login form redirects on | `src/lib/auth.ts:authorize` |
| 1.2.4 Issue Session Token | Builds the JWT (id, anonymousId, role, fullName, image, gradeLevel, sessionVersion). Strategy `jwt`, `maxAge` 8 h | `src/lib/auth.ts:callbacks.jwt` (sign-in branch), `callbacks.session` |
| 1.2.5 Check Active Session | On every protected API call it re-reads role, status and `sessionVersion` and fails closed on any mismatch. The JWT callback also re-syncs status and image every 5 min, marking the token `BANNED` on a role or version change | `src/lib/serverSession.ts:getActiveServerSession`, `src/lib/permissions.ts:requireAdminSession/requireSuperAdminSession`, `src/lib/auth.ts:callbacks.jwt` |

## Level 3 — 1.3 Verify Email & Recover Account

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E5["E5 Email Service"]:::ext

    P1_3_1("1.3.1<br/>Confirm Email Code"):::proc
    P1_3_2("1.3.2<br/>Reissue Verification Code"):::proc
    P1_3_3("1.3.3<br/>Issue Recovery Challenge"):::proc
    P1_3_4("1.3.4<br/>Verify Recovery Code"):::proc
    P1_3_5("1.3.5<br/>Reset Password"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    E1 -->|"email, 6-digit code"| P1_3_1
    D24 -->|"limit windows"| P1_3_1
    P1_3_1 -->|"hit counts"| D24
    D1 -->|"verified flag, status"| P1_3_1
    D2 -->|"latest verification token"| P1_3_1
    P1_3_1 -->|"token used"| D2
    P1_3_1 -->|"email verified at"| D1
    P1_3_1 -->|"verified or invalid"| E1

    E1 -->|"email"| P1_3_2
    D24 -->|"limit windows"| P1_3_2
    P1_3_2 -->|"hit counts"| D24
    D1 -->|"verified flag, status"| P1_3_2
    P1_3_2 -->|"old tokens revoked,<br/>new token"| D2
    P1_3_2 -->|"verification code"| E5
    P1_3_2 -->|"neutral message"| E1

    E1 -->|"email, primary or<br/>recovery inbox"| P1_3_3
    D24 -->|"limit and cooldown windows"| P1_3_3
    P1_3_3 -->|"hit counts"| D24
    P1_3_3 -->|"neutral message,<br/>recovery cookie"| E1
    D1 -->|"status, emails,<br/>recovery verified"| P1_3_3
    P1_3_3 -->|"ownership challenge"| D2
    P1_3_3 -->|"8-digit recovery code"| E5

    E1 -->|"recovery cookie,<br/>8-digit code"| P1_3_4
    D24 -->|"limit windows"| P1_3_4
    P1_3_4 -->|"hit counts"| D24
    D2 -->|"challenge hash, attempts"| P1_3_4
    D1 -->|"locked account row"| P1_3_4
    P1_3_4 -->|"attempt count, challenge used,<br/>old resets revoked, reset token"| D2
    P1_3_4 -->|"reset cookie or invalid"| E1

    E1 -->|"reset cookie or link token,<br/>new password"| P1_3_5
    D24 -->|"limit windows"| P1_3_5
    P1_3_5 -->|"hit counts"| D24
    D2 -->|"reset token hash"| P1_3_5
    D1 -->|"locked account row, status"| P1_3_5
    P1_3_5 -->|"password hash,<br/>session version +1"| D1
    P1_3_5 -->|"tokens and challenges used"| D2
    P1_3_5 -->|"reset result"| E1
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.3.1 Confirm Email Code | Rate limits per device, IP and email. Checks the newest unused token against the salted HMAC. In one transaction it claims the token (conditional `updateMany`) and sets `emailVerifiedAt`. Banned and already-verified accounts get the same "invalid" reply | `src/app/api/auth/verify-email/route.ts:POST`, `src/lib/emailVerification.ts:matchesVerificationCode` |
| 1.3.2 Reissue Verification Code | For an unverified, non-banned account: revokes the old tokens, stores a new one and emails the code. The reply is the same whether or not the account exists | `src/app/api/auth/resend-verification/route.ts:POST` |
| 1.3.3 Issue Recovery Challenge | Rate limits per device, IP, account and resend cooldown, then answers at once with a neutral message and an HttpOnly `kt-recovery` cookie. Inside `after()` it looks up the account and writes a `RecoveryChallenge` (15 min). It mails the 8-digit code to the primary address, or to the recovery address only if that one is verified | `src/app/api/auth/forgot-password/route.ts:POST`, `src/lib/recovery.ts:recoveryLimit` |
| 1.3.4 Verify Recovery Code | Matches the cookie secret to the challenge and counts attempts (max 5). Locks the user row (`FOR UPDATE`), claims the challenge, revokes old reset tokens and creates a `PasswordResetToken`. The reset token goes back as the `kt-password-reset` cookie | `src/app/api/auth/recovery/route.ts:POST` |
| 1.3.5 Reset Password | Validate first checks only that the token is live. Reset hashes the new password, locks the row and claims the token. It saves the hash, bumps `sessionVersion` (logs out every session) and marks all open reset tokens and challenges used. It also serves the 48-hour admin activation link from 1.5.5 | `src/app/api/auth/reset-password/validate/route.ts:POST`, `src/app/api/auth/reset-password/route.ts:POST` |

## Level 3 — 1.4 Manage Own Profile

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E6["E6 File Storage (UploadThing)"]:::ext

    P1_2("1.2<br/>Authenticate User"):::proc
    P1_4_1("1.4.1<br/>Update Profile Details"):::proc
    P1_4_2("1.4.2<br/>Change Password"):::proc
    P1_4_3("1.4.3<br/>Manage Profile Picture"):::proc
    P1_4_4("1.4.4<br/>Verify Recovery Email"):::proc
    P1_4_5("1.4.5<br/>Check Deletion Eligibility"):::proc
    P1_4_6("1.4.6<br/>Delete Account Records"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D6[("D6 Classes")]:::store
    D9[("D9 Completion Certificates")]:::store
    D10[("D10 Class Appeals")]:::store
    D11[("D11 Abuse Reports")]:::store
    D12[("D12 Topic Requests")]:::store
    D13[("D13 Class Recommendations")]:::store
    D14[("D14 Question Bank")]:::store
    D17[("D17 Question Requests")]:::store
    D20[("D20 Chatbot Misses")]:::store
    D21[("D21 Audit Log")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    P1_2 -->|"active session"| P1_4_1
    P1_2 -->|"active session"| P1_4_3

    E2 -->|"contact, section, grade,<br/>recovery email"| P1_4_1
    E3 -->|"contact, section, grade,<br/>recovery email"| P1_4_1
    D1 -->|"emails, password hash"| P1_4_1
    P1_4_1 -->|"profile fields,<br/>recovery email reset"| D1
    P1_4_1 -->|"updated profile"| E2
    P1_4_1 -->|"updated profile"| E3

    E2 -->|"current and new password"| P1_4_2
    E3 -->|"current and new password"| P1_4_2
    E4 -->|"current and new password"| P1_4_2
    D1 -->|"password hash"| P1_4_2
    P1_4_2 -->|"new hash, session version +1"| D1
    P1_4_2 -->|"password updated"| E2
    P1_4_2 -->|"password updated"| E3
    P1_4_2 -->|"password updated"| E4

    E2 -->|"picture upload or removal"| P1_4_3
    E3 -->|"picture upload or removal"| P1_4_3
    E4 -->|"picture upload or removal"| P1_4_3
    D1 -->|"picture lock, image key,<br/>status, role"| P1_4_3
    E6 -->|"uploaded picture URL and key"| P1_4_3
    P1_4_3 -->|"sanitised image,<br/>delete raw and old files"| E6
    P1_4_3 -->|"image URL and key"| D1
    P1_4_3 -->|"picture info"| E2
    P1_4_3 -->|"picture info"| E3
    P1_4_3 -->|"picture info"| E4

    E2 -->|"recovery email, 6-digit code"| P1_4_4
    E3 -->|"recovery email, 6-digit code"| P1_4_4
    E4 -->|"recovery email, 6-digit code"| P1_4_4
    D1 -->|"recovery email, verified flag"| P1_4_4
    P1_4_4 -->|"recovery email, verified at"| D1
    D2 -->|"latest recovery email token"| P1_4_4
    P1_4_4 -->|"token issued and used,<br/>open challenges revoked"| D2
    P1_4_4 -->|"recovery email code"| E5
    D24 -->|"send and verify windows"| P1_4_4
    P1_4_4 -->|"hit counts"| D24

    E2 -->|"password, DELETE confirmation"| P1_4_5
    E3 -->|"password, DELETE confirmation"| P1_4_5
    D24 -->|"delete window"| P1_4_5
    P1_4_5 -->|"hit count"| D24
    D1 -->|"password hash, tutor profile"| P1_4_5
    D9 -->|"certificate counts"| P1_4_5
    D6 -->|"classes with enrollments"| P1_4_5
    D14 -->|"authored question count"| P1_4_5
    P1_4_5 -->|"blocked: records in use"| E2
    P1_4_5 -->|"blocked: records in use"| E3
    P1_4_5 -->|"eligible account"| P1_4_6
    D6 -->|"tutor's class IDs"| P1_4_6
    P1_4_6 -->|"user link cleared"| D20
    P1_4_6 -->|"reviewer cleared"| D10
    P1_4_6 -->|"reviewer cleared"| D11
    P1_4_6 -->|"resolver cleared"| D17
    P1_4_6 -->|"own admin entries deleted"| D21
    P1_4_6 -->|"admin's recommendations deleted"| D13
    P1_4_6 -->|"tutor and class links cleared"| D12
    P1_4_6 -->|"tutor profile, user deleted"| D1
    P1_4_6 -->|"account deleted"| E2
    P1_4_6 -->|"account deleted"| E3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.4.1 Update Profile Details | Learners and tutors only (role-checked). Validates contact (PH mobile), section and grade. Changing the recovery email requires the current password and must differ from the primary email; the new address starts unverified | `src/app/api/learner/profile/route.ts:PATCH`, `src/app/api/tutor/profile/route.ts:PATCH`, `src/lib/recoveryEmail.ts:recoveryEmailUpdateData` |
| 1.4.2 Change Password | Shared by all three roles: verifies the current password, stores the new bcrypt hash and increments `sessionVersion`, which ends every other session | `src/app/api/{learner,tutor,admin}/profile/password/route.ts:POST`, `src/lib/changePassword.ts:changeOwnPassword` |
| 1.4.3 Manage Profile Picture | Reads picture info and deletes the picture unless an admin has locked it. On upload, the middleware rejects locked accounts. The callback re-checks status, role and lock, fetches the raw file, re-encodes it to strip EXIF, uploads the clean copy and saves the URL and key. It then deletes the raw file and the old picture | `src/app/api/user/profile-picture/route.ts:GET/DELETE`, `src/app/api/uploadthing/core.ts:profilePicture` |
| 1.4.4 Verify Recovery Email | Reads the address and its status, and saves a new one (password needed to change it). Sends a 6-digit code after revoking older tokens. Checks the code, and in one transaction claims the token, sets `recoveryEmailVerifiedAt` and revokes open recovery challenges. Each user has a send limit and a verify limit | `src/app/api/user/recovery-email/route.ts:GET/PATCH/POST`, `src/app/api/user/recovery-email/verify/route.ts:POST` |
| 1.4.5 Check Deletion Eligibility | Learners and tutors only. Requires a same-origin request, the per-user `ACCOUNT_DELETE` limit, the password and the text "DELETE". Blocks (409) when the account has completion certificates. For a tutor it also blocks when a class has enrollments or the tutor authored questions | `src/app/api/account/route.ts:DELETE` (lines 8–53) |
| 1.4.6 Delete Account Records | In one transaction: nulls user links on chatbot misses, appeals, reports and question requests. Deletes the user's audit entries and recommendations. For a tutor, clears directed and fulfilled topic-request links and deletes the tutor profile. Finally deletes the user | `src/app/api/account/route.ts:DELETE` (lines 56–69) |

## Level 3 — 1.5 Review Registrations & Moderate Accounts

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E6["E6 File Storage (UploadThing)"]:::ext

    P1_2("1.2<br/>Authenticate User"):::proc
    P1_5_1("1.5.1<br/>List Accounts"):::proc
    P1_5_2("1.5.2<br/>Decide Registration"):::proc
    P1_5_3("1.5.3<br/>Change Account Status"):::proc
    P1_5_4("1.5.4<br/>Moderate Profile Picture"):::proc
    P1_5_5("1.5.5<br/>Manage Admin Accounts"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D3[("D3 Notifications")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    P1_2 -->|"active admin session"| P1_5_1
    P1_2 -->|"super admin session"| P1_5_5

    E4 -->|"filters, search, sort"| P1_5_1
    D1 -->|"pending and active accounts"| P1_5_1
    P1_5_1 -->|"registration queue, user list"| E4

    E4 -->|"approve or decline, reason"| P1_5_2
    D1 -->|"pending status"| P1_5_2
    P1_5_2 -->|"ACTIVE or DECLINED"| D1
    P1_5_2 -->|"approval notice"| D3
    P1_5_2 -->|"approved or declined entry"| D21
    P1_5_2 -->|"decision result"| E4

    E4 -->|"status, reason, duration"| P1_5_3
    D1 -->|"target role"| P1_5_3
    P1_5_3 -->|"status, reason, expiry"| D1
    P1_5_3 -->|"status change entry"| D21
    P1_5_3 -->|"updated status"| E4

    E4 -->|"warn, remove, lock, unlock"| P1_5_4
    D1 -->|"role, image key, lock"| P1_5_4
    P1_5_4 -->|"delete picture request"| E6
    P1_5_4 -->|"image cleared, lock flag"| D1
    P1_5_4 -->|"picture notice"| D3
    P1_5_4 -->|"picture action entry"| D21
    P1_5_4 -->|"action result"| E4

    E4 -->|"new admin details,<br/>admin status change"| P1_5_5
    D22 -->|"allowed email domains"| P1_5_5
    D1 -->|"admins, duplicate email,<br/>ADM counter"| P1_5_5
    P1_5_5 -->|"next ADM count, new admin,<br/>admin status"| D1
    P1_5_5 -->|"48-hour activation token"| D2
    P1_5_5 -->|"admin created or<br/>status entry"| D21
    P1_5_5 -->|"admin set-up link"| E5
    P1_5_5 -->|"admin list, activation URL"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.5.1 List Accounts | Paged, searchable list of `PENDING` non-admin applicants, and of learner and tutor accounts (declined ones hidden by default). Admins see real names here; peers never do | `src/app/api/admin/registrations/route.ts:GET`, `src/app/api/admin/users/route.ts:GET` |
| 1.5.2 Decide Registration | For a `PENDING` account only, in one transaction: sets `ACTIVE` or `DECLINED` (with reason), writes an audit entry and, on approval only, a `REGISTRATION_APPROVED` notification | `src/app/api/admin/registrations/[userId]/route.ts:PATCH`, `src/lib/notifications.ts:notify` |
| 1.5.3 Change Account Status | Suspends (optionally with a duration that sets `statusExpiresAt`), bans or reactivates a learner or tutor. Admin targets are refused. Writes an audit entry; no notification | `src/app/api/admin/users/[userId]/route.ts:PATCH`, `src/lib/moderation.ts:computeExpiresAt` |
| 1.5.4 Moderate Profile Picture | `WARN`, `REMOVE` (deletes the file in UploadThing first), `LOCK` or `UNLOCK` a non-admin's picture. Each action writes an audit entry and notifies the user | `src/app/api/admin/users/[userId]/avatar-action/route.ts:POST` |
| 1.5.5 Manage Admin Accounts | Super admin only. Lists admins with counts. Creates an `ADMIN` (never `SUPER_ADMIN`) with an `ADM-` ID, a random unusable password, a 48-hour `PasswordResetToken` and an audit entry, then emails the set-up link. Suspends or reactivates a standard admin but never self or a super admin | `src/app/api/admin/admins/route.ts:GET/POST`, `src/app/api/admin/admins/[adminId]/route.ts:GET/PATCH`, `src/lib/idGenerator.ts:generateAnonymousId("ADMIN")` |

## Level 3 — 1.6 Deliver Notifications

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P1_2("1.2<br/>Authenticate User"):::proc
    P1_6_1("1.6.1<br/>List Notifications"):::proc
    P1_6_2("1.6.2<br/>Mark Notifications Read"):::proc

    D3[("D3 Notifications")]:::store

    P1_2 -->|"active session"| P1_6_1
    P1_2 -->|"active session"| P1_6_2

    E2 -->|"bell or list request"| P1_6_1
    E3 -->|"bell or list request"| P1_6_1
    E4 -->|"bell or list request"| P1_6_1
    D3 -->|"own notifications,<br/>unread count"| P1_6_1
    P1_6_1 -->|"notifications, unread count"| E2
    P1_6_1 -->|"notifications, unread count"| E3
    P1_6_1 -->|"notifications, unread count"| E4

    E2 -->|"IDs or mark all"| P1_6_2
    E3 -->|"IDs or mark all"| P1_6_2
    E4 -->|"IDs or mark all"| P1_6_2
    P1_6_2 -->|"read at"| D3
    D3 -->|"unread count"| P1_6_2
    P1_6_2 -->|"new unread count"| E2
    P1_6_2 -->|"new unread count"| E3
    P1_6_2 -->|"new unread count"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.6.1 List Notifications | Returns the caller's newest notifications (`take` clamped to 1–50; the bell asks for 8) and the unread count. Always filtered by the caller's own `userId` | `src/app/api/notifications/route.ts:GET` |
| 1.6.2 Mark Notifications Read | Sets `readAt` on the given IDs or on all unread ones, always scoped to the caller's `userId`, then returns the new unread count | `src/app/api/notifications/read/route.ts:POST` |

## Level 3 — 1.7 Handle Contact Messages

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E4["E4 Administrator"]:::ext

    P1_2("1.2<br/>Authenticate User"):::proc
    P1_7_1("1.7.1<br/>Accept Contact Message"):::proc
    P1_7_2("1.7.2<br/>Alert Administrators"):::proc
    P1_7_3("1.7.3<br/>List Contact Messages"):::proc
    P1_7_4("1.7.4<br/>Mark Message Handled"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D4[("D4 Contact Messages")]:::store
    D21[("D21 Audit Log")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    E1 -->|"name, email, category,<br/>message"| P1_7_1
    D24 -->|"device and IP windows"| P1_7_1
    P1_7_1 -->|"hit counts"| D24
    P1_7_1 -->|"new message"| D4
    P1_7_1 -->|"receipt or errors"| E1
    P1_7_1 -->|"message category"| P1_7_2
    D1 -->|"active admin IDs"| P1_7_2
    P1_7_2 -->|"new message alerts"| D3

    P1_2 -->|"active admin session"| P1_7_3
    P1_2 -->|"active admin session"| P1_7_4
    E4 -->|"status filter, page"| P1_7_3
    D4 -->|"messages, open count"| P1_7_3
    P1_7_3 -->|"contact inbox"| E4
    E4 -->|"handled or reopened"| P1_7_4
    D4 -->|"current status, category"| P1_7_4
    P1_7_4 -->|"status, handler, handled at"| D4
    P1_7_4 -->|"handled or reopened entry"| D21
    P1_7_4 -->|"updated message"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 1.7.1 Accept Contact Message | Public on purpose (logged-out, suspended or banned users need it). Device and IP rate limit, the `read` request queue and the Zod `contactMessageSchema`, then inserts the `ContactMessage` | `src/app/api/contact/route.ts:handlePost` |
| 1.7.2 Alert Administrators | In the same transaction, finds every `ACTIVE` `ADMIN`/`SUPER_ADMIN` and writes one `CONTACT_MESSAGE_NEW` notification each. The text holds only the category, never the sender's details | `src/app/api/contact/route.ts:handlePost`, `src/lib/notifications.ts:notifyMany` |
| 1.7.3 List Contact Messages | Admins only. Lists `OPEN` messages oldest first or `HANDLED` ones newest first, with paging and the open count | `src/app/api/admin/contact-messages/route.ts:GET` |
| 1.7.4 Mark Message Handled | Switches the status (409 if unchanged), sets or clears `handledById`/`handledAt` and writes an audit entry whose reason is only the category label | `src/app/api/admin/contact-messages/[messageId]/route.ts:PATCH` |

## Notes

- **Session check (1.2.5).** Every protected route in every module calls `getActiveServerSession` (or `requireAdminSession`/`requireSuperAdminSession`, which wrap it). That read of role, status and `sessionVersion` from D1 is drawn only here. A password change (1.4.2) or reset (1.3.5) increments `sessionVersion`, which invalidates every existing JWT at once. `src/proxy.ts` only checks the JWT (no DB read).
- **Rate limits (D24).** Failed sign-ins only (`peekLimits` then `checkLimits` on failure); register; verify-email and resend-verification (device, IP, email); forgot-password, recovery and reset-password/validate (device, IP, account, resend cooldown via `src/lib/recovery.ts:recoveryLimit`); reset-password; recovery-email send and verify (per user); account delete (per user); contact (device, IP). Admin routes are not rate-limited.
- **No account enumeration.** Resend-verification always returns the same message. Forgot-password replies before the lookup or SMTP send even starts (`after()`). Sign-in uses a dummy bcrypt hash for unknown emails. The login form does show field-specific errors (`EMAIL_NOT_FOUND`/`INCORRECT_PASSWORD`), so sign-in itself does reveal whether an email exists.
- **Token storage (D2).** Only hashes are stored: verification and recovery-email codes as salted HMAC-SHA256 (`emailVerification.ts`), reset tokens and recovery challenges as SHA-256 (`passwordReset.ts`). Raw recovery and reset secrets travel only in HttpOnly, SameSite=strict cookies scoped to their API paths. Admin activation links carry the raw token in the URL (48 h).
- **Transactions.** These steps each run in one transaction: registration (user + tutor profile + verification token), verify-email, recovery (with `SELECT … FOR UPDATE` on `users`), reset-password, recovery-email verify, account deletion, registration decision, status change, avatar action, admin creation, admin status, the contact message and its alerts, and contact-message handling.
- **Account deletion cascades.** Beyond the explicit writes in 1.4.6, `tx.user.delete` / `tx.tutorProfile.delete` cascade in the DB (`prisma/schema.prisma` `onDelete: Cascade`). That removes the user's notifications, auth tokens, enrollments, filed reports, topic requests, received recommendations and test attempts, and for a tutor their (enrollment-free) classes, sessions, appeals, certifications and qualifying attempts. These cascades are not drawn as flows.
- **Notifications fan-out.** In this module only 1.5.2 (approval only), 1.5.4 (all four picture actions) and 1.7.2 (every active admin) write D3. Modules 2.0–4.0 also write D3, but users read and clear notifications only through 1.6.
- **Privacy.** `/api/admin/*` routes are the only ones in this module that return real names and emails, and they require an admin session. The audit log for contact messages stores only the category. Profile pictures are re-encoded server-side (EXIF/GPS stripped) because peers can see avatars. The JWT carries `anonymousId`, which other modules use for every peer-facing view.
- **Declined applicants.** The registration route sets `DECLINED` (not `BANNED`, despite the code comment in `src/app/api/admin/registrations/[userId]/route.ts` and `src/lib/notifications.ts`). 1.2.3 then sends them to `/account-declined` with the reason.
- **Admin accounts.** The `IdCounter` row for `ADMIN` is upserted and then bumped past any `ADM-xxxx` already taken by seeded accounts. Learner and tutor IDs use a plain atomic increment (`idGenerator.ts`).
