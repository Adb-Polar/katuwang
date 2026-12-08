# Authentication and access control

How sign-up, sign-in, sessions and role checks work. This replaces the 2026-08 step-by-step build guide; that guide is in git history (tag `docs-archive-2026-12`, `docs/reference/auth-implementation.md`).

## Pieces

| File | Role |
|---|---|
| `src/lib/auth.ts` | NextAuth 4 options: one Credentials provider, JWT sessions (8 h), `jwt` and `session` callbacks |
| `src/lib/password.ts` | bcryptjs, cost 12, run through the `password` lane of the request queue |
| `src/lib/registration.ts` | `registerAccount()`: the one place a `User` (plus `TutorProfile`) is created. Used by `POST /api/register` and the dev data factory |
| `src/lib/serverSession.ts` | `getActiveServerSession()`: the server-side check every API route uses |
| `src/lib/permissions.ts` | `isAdminRole()` (`ADMIN` or `SUPER_ADMIN`), `isSuperAdminRole()`, `requireSuperAdminSession()` |
| `src/proxy.ts` | Next.js 16 proxy (formerly middleware): role guards for portal pages and the `kt-device` cookie |
| `src/lib/idGenerator.ts` | `generateAnonymousId()`: `STU-`, `TUT-` or `ADM-####` from the `IdCounter` table |

## Sign-up

`/register/learner` and `/register/tutor` post to `POST /api/register`.
- The request body is checked with the schemas in `src/lib/validations/auth.ts`. Fields: name, email, password, optional recovery email, grade, LRN, adviser, section, contact and consent.
- The route checks, in order:
  1. rate limits (`REGISTER_DEVICE`, `REGISTER_IP`);
  2. that `registrationOpen` is on;
  3. the sign-up email-domain allowlist.
- It then calls `registerAccount()`. The new account's status is:
  - `PENDING` when `requireRegistrationApproval` is on;
  - `ACTIVE` otherwise.
- **Email verification.** When verification is required, the server stores a six-digit code in `VerificationToken` and emails it; the code is valid for 10 minutes. Verification is required when the platform setting `requireEmailVerification` is on, or the env var `REQUIRE_SIGNUP_EMAIL_VERIFICATION=true` is set. The user enters the code at `/verify-email` (`POST /api/auth/verify-email`) and can request a new one with `POST /api/auth/resend-verification`.

## Sign-in (`authorize` in `src/lib/auth.ts`)

`/login` uses NextAuth's credentials sign-in. The steps, in order:

1. **Rate limit.** Failed sign-ins are rate-limited per device and email (`LOGIN_DEVICE`) and per IP (`LOGIN_IP`). Successful sign-ins never count.
2. **Look up the account.** An unknown email still runs a dummy bcrypt check, so the response takes about as long as a wrong password. The thrown error codes `EMAIL_NOT_FOUND` and `INCORRECT_PASSWORD` let the form show which field is wrong.
3. **Expired suspension.** A suspension whose `statusExpiresAt` has passed is lifted at this point.
4. **Account status.** `SUSPENDED` and `BANNED` accounts are refused with a message.
5. **Unverified email.** Sign-in is refused with `ACCOUNT_UNVERIFIED`, and the form redirects to `/account-unverified`. This happens only when verification is required, as described above.
6. **Approval status.** `PENDING` goes to `/pending-approval`. `DECLINED` goes to `/account-declined`, which shows the reason.
7. **Session token.** The JWT gets `id`, `anonymousId`, `role`, `fullName`, `gradeLevel`, `image` and `sessionVersion`.

If too many bcrypt checks are waiting in the `password` lane, sign-in fails with "The server is busy right now".

## Sessions and live account checks

- **The token** lasts 8 hours. Every 5 minutes the `jwt` callback re-reads `role`, `status` and `sessionVersion` from the database. If the role or `sessionVersion` has changed, the token is marked `BANNED`, and the proxy then sends the user to `/login?reason=account-inactive`.
- **`sessionVersion`** goes up when a password is changed or reset (`src/lib/changePassword.ts`, `api/auth/reset-password`). This logs out every other session.
- **API routes never trust the token alone.** `getActiveServerSession()` re-reads the account on every call. It returns `null` unless all of these hold, and any database error also returns `null`:
  - the account still exists;
  - its status is `ACTIVE`;
  - its role is the same as in the token;
  - its `sessionVersion` is the same as in the token.

## Role checks

- **Pages:** `src/proxy.ts` guards `/dashboard`, `/admin`, `/tutor` and `/learner`. Anyone who isn't signed in goes to `/login`. A signed-in user with the wrong role goes to `/unauthorized`:
  - `/admin/**` needs `ADMIN` or `SUPER_ADMIN`;
  - `/admin/admins` and `/admin/audit-log` need `SUPER_ADMIN`;
  - `/tutor/**` needs `STUDENT_TUTOR`;
  - `/learner/**` needs `STUDENT_LEARNER`.

  `/dashboard` redirects each role to its own portal.
- **API routes:** the proxy skips `/api`, so each route checks for itself:

  ```ts
  const session = await getActiveServerSession();
  if (!session || session.user.role !== "STUDENT_TUTOR") {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  ```

  Admin routes use `isAdminRole(session.user.role)`, and super-admin routes use `requireSuperAdminSession()`.

## Related

- Password reset and recovery email: [password-recovery.md](password-recovery.md)
- Admin approval, verification and domain settings: [ADMIN.md](../reference/roles/ADMIN.md#user-management-adminusers)
- Rate-limit and queue variables: [setup.md](../guides/setup.md#environment-variables)
