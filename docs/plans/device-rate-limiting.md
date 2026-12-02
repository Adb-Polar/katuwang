# Device-aware, env-configurable rate limiting + client-first validation

## Context
Students on the same school Wi-Fi share one public IP. Most public limits are keyed by IP alone (register is 5/hr per IP), so one classroom can lock everyone out, and students have already hit "Too many sign-in attempts". Login is keyed by IP + email, and it counts **every** attempt, including successful ones and repeat logins to shared or demo accounts. Every limit is also hardcoded, so it can't be tuned per deployment. And wrong form input reaches the server and uses up a slot.

Goals:
1. Count limits **per device** (a random cookie) with a looser **per-IP ceiling** sized for a classroom, so a bot that clears cookies is still capped.
2. Give **every limited route** its own env vars for max requests and window length, with today's numbers as defaults.
3. For forms, **validate on the client with the same Zod schema** and only call the server once it passes. The server keeps its validation as the final check.

## Step 0: Branch
`feat/defense-demo-seed` (the newest branch) is checked out in `/home/hikaru/Capstone/katuwang`, so this worktree creates a new branch from it:
`git switch -c feat/device-rate-limiting feat/defense-demo-seed`. All paths below refer to that branch.
The first commit also writes this plan to `docs/plans/device-rate-limiting.md` (project rule).

## 1. Device ID cookie: `src/lib/deviceId.ts` (new) + `src/proxy.ts`
- `DEVICE_COOKIE = "kt-device"`. The value comes from `crypto.randomUUID()`. The cookie is httpOnly, `sameSite: "lax"`, `secure` in production, `path: "/"`, and lasts 1 year. It's a random security token that isn't tied to the account, so it doesn't conflict with RA 10173.
- `readDeviceId(headers)` reads the cookie from either a `Headers` object or NextAuth's plain header record (same pattern as `clientIp`), checks it's a UUID, and returns `null` otherwise.
- `src/proxy.ts`: today the matcher only covers protected portals, so `/login` and `/register` never get a cookie. Changes:
  - Widen the matcher to all page routes (exclude `api`, `_next/static`, `_next/image` and static files).
  - Keep `withAuth` but call it only for `/dashboard`, `/admin`, `/tutor` and `/learner`. Public pages get `NextResponse.next()`.
  - On either response, set `kt-device` if it's missing or invalid.
- A request with no valid cookie (curl, bots) falls back to a shared `nodevice:<ip>` device key, so it gets the tight device limit across that whole IP.

## 2. Limiter + config: `src/lib/rateLimit.ts`, `src/lib/rateLimitRules.ts` (new)
- Move `positiveInt` from `src/lib/requestQueue.ts` into a shared `src/lib/envNumber.ts` and import it from both files, so there's no duplicate copy.
- `rateLimitRules.ts` gets a typed `RATE_LIMIT_RULES` record of `{ max, windowSec }` defaults. `ruleFor(name, env = process.env)` reads `RATE_LIMIT_<NAME>_MAX` and `RATE_LIMIT_<NAME>_WINDOW_SEC`, and falls back to the default when a value is missing, invalid or ≤ 0. This mirrors `laneOptions()` in requestQueue.
- `rateLimit.ts` additions, keeping the existing `rateLimit`, `clientIp`, `tooManyRequests` and `rateLimitEnabled`:
  - `checkLimits(buckets: {key, rule}[])` counts a hit on every bucket and returns `{ ok, retryAfter }` using the largest `retryAfter`.
  - `peekLimits(buckets)` checks without counting. It's used by login.
  - `deviceBuckets(req, scope, deviceRule, ipRule, extra?)` builds `[scope:dev:<device|nodevice:ip>, scope:ip:<ip>, ...extra]`, so routes don't repeat the key format.
  - `limitOr429(...)` returns `NextResponse | null`, so each route is one line.

### Rules and defaults (env name = `RATE_LIMIT_<RULE>_MAX` / `_WINDOW_SEC`)
| Rule | Route | Default | Change |
|---|---|---|---|
| LOGIN_DEVICE | NextAuth authorize (device + email) | 10 / 600s | **failed attempts only** |
| LOGIN_IP | NextAuth authorize (IP, all emails) | 100 / 600s | failed attempts only, new ceiling |
| REGISTER_DEVICE | POST /api/register | 5 / 3600s | was per-IP |
| REGISTER_IP | POST /api/register | 100 / 3600s | new classroom ceiling |
| RECOVERY_DEVICE / RECOVERY_IP / RECOVERY_ACCOUNT / RECOVERY_RESEND | `recoveryLimit()` in `src/lib/recovery.ts` (forgot-password, recovery, reset validate) | 10 / 100 / 3 per 900s, resend 1 / 60s | IP 10 → device 10, plus IP 100 |
| RESET_PASSWORD_DEVICE / _IP | /api/auth/reset-password | 10 / 100 per 900s | |
| VERIFY_EMAIL_DEVICE / _IP / _EMAIL | /api/auth/verify-email | 10 / 100 / 5 per 900s | |
| RESEND_VERIFY_DEVICE / _IP / _EMAIL | /api/auth/resend-verification | 5 / 50 / 3 per 900s | |
| CONTACT_DEVICE / _IP | /api/contact | 5 / 50 per 3600s | replaces `MAX_MESSAGES_PER_HOUR` |
| ACCOUNT_DELETE | /api/account (user) | 5 / 900s | key becomes user only |
| RECOVERY_EMAIL_SEND / _VERIFY | /api/user/recovery-email (+ /verify) (user) | 3 / 10 per 900s | |
| CHATBOT | /api/chatbot (user) | 20 / 60s | |
| SEARCH | /api/search (user) | 40 / 60s | |

Routes keyed by user ID aren't affected by shared Wi-Fi. They just get configurable values.

### Login (`src/lib/auth.ts`)
`authorize()` checks the buckets with `peekLimits` before the password check and throws the existing "Too many sign-in attempts" if either is full. It calls `checkLimits` only when the result is `EMAIL_NOT_FOUND` or a wrong password. Successful logins never count, which fixes the shared and demo account case. The device comes from `req.headers.cookie`.

## 3. Client-first validation (same Zod schema on both sides)
**Make the schemas importable in the browser:**
- `src/lib/validations/password.ts`: replace `Buffer.byteLength(v, "utf8")` with `new TextEncoder().encode(v).length`.
- `src/lib/validations/auth.ts` and `profile.ts`: replace `z.nativeEnum(GradeLevel)` from `@prisma/client` with `z.enum(...)` built from `GRADE_LEVELS` in `src/lib/gradeLevels.ts`, which already uses only `import type`. The inferred type is the same string union.

**Shared helper** `validateForm(form, schema, data)` in `src/lib/formValidation.ts`: runs `safeParse`. If it fails, it sends the issues through the existing `reportServerFieldErrors(form, { fieldErrors })` (same `{path, message}` shape the API returns), so errors appear inline in `ValidatedForm`. It returns the parsed data or `null`.

**Forms**, where each `onSubmit` returns before `fetch` if `validateForm` fails:
- `RegisterForm.tsx` → `registerSchema`. This adds the common-password list, the 72-byte limit, email 191 characters, recovery email and contact info 200.
- `ForgotPasswordForm.tsx` → `forgotPasswordSchema` (email step) and an 8-digit check (code step).
- `ResetPasswordForm.tsx` → `resetPasswordSchema`.
- `VerifyEmailForm.tsx` → switch to `ValidatedForm`, plus `verifyEmailSchema`.
- `ResendVerificationButton.tsx` → `resendVerificationSchema` before sending.
- `ContactForm.tsx` → `contactMessageSchema`. This adds the name character rule and the 20-character minimum after trimming.
- `profile/RecoveryEmailSettings.tsx` → `updateProfileSchema.pick({recoveryEmail, currentPassword})`, plus "not the same as primary email".
- Login, chatbot and search already check everything the server does. Search also gets the server-side `q.length > 100` cap that only exists on the client today.

Some checks can't be done in the browser: duplicate email, the email domain allowlist and PH mobile normalization. These stay server-only. Checking duplicate email from the client would let anyone find out whether a student has an account.

## 4. Docs and config
- `.env.example`: a commented block listing every `RATE_LIMIT_*_MAX` / `_WINDOW_SEC` with its default, next to the existing `QUEUE_*` block.
- `Changes.md` new Part, `docs/backlog/TOTEST.txt` entries (below), `docs/plans/device-rate-limiting.md`.

## Verification
- **Unit tests (Vitest):**
  - `src/lib/__tests__/rateLimitRules.test.ts`: defaults, env overrides, and invalid / 0 / blank values falling back.
  - `rateLimit.test.ts`: `checkLimits` with several buckets, `peekLimits` not counting, the `nodevice` fallback.
  - `deviceId.test.ts`: cookie parsing from both header shapes, rejecting non-UUIDs.
  - `formValidation`: `validateForm` reports field errors.
  - Schema tests: TextEncoder byte limit, grade enum.
  - Update `RegisterForm.test.tsx` and `passwordRecovery.test.tsx` so invalid input makes **no fetch call**.
- **Commands:** `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`. The build catches Node-only APIs leaking into client bundles.
- **Manual (TOTEST):** with `RATE_LIMIT_REGISTER_DEVICE_MAX=2`, register from two browser profiles on the same machine (same IP) and confirm each gets its own 2. Clear cookies and confirm the IP ceiling still applies. Confirm `kt-device` is set on `/login` and is httpOnly. Log in to one account 15 times successfully and confirm there's no 429. Make 11 wrong passwords and confirm a 429. Submit bad register, contact and reset input and confirm the Network tab shows no request. Confirm protected portals still redirect when logged out.
