# Local setup and environment variables

## Run it locally

```bash
pnpm install              # also runs `prisma generate`
cp .env.example .env      # then fill in the values below
npx prisma db push        # sync schema with your local database
pnpm seed                 # curriculum catalog (see seeding.md)
pnpm dev                  # http://localhost:3000
```

Switch which database `DATABASE_URL` points to with `pnpm db:local`, `pnpm db:cloud` or `pnpm db:target`. Check migration state with `pnpm db:status`. To encrypt your local MariaDB on disk, see [database-encryption.md](database-encryption.md) and check it with `pnpm db:encryption`.

## Environment variables

`.env.example` is the template. This table lists every variable the code reads.

| Variable | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Active Prisma connection (MySQL/MariaDB) |
| `LOCAL_DATABASE_URL`, `CLOUD_DATABASE_URL` | for `pnpm db:*` | Targets that `scripts/switch-db.mjs` copies into `DATABASE_URL` |
| `AIVEN_CA_CERT` / `DATABASE_CA_CERT` / `DB_CA_CERT` (or `*_PATH`) | cloud DB | CA certificate for TLS verification (`src/lib/prisma.ts`) |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | yes | NextAuth. Generate the secret with `openssl rand -base64 32` |
| `UPLOADTHING_TOKEN` | for avatars | Profile-picture uploads |
| `EMAIL_PROVIDER` | for email | `brevo`, `resend` or `smtp`. See [Email](#email) |
| `BREVO_API_KEY`, `BREVO_FROM_EMAIL`, `BREVO_FROM_NAME` | Brevo | HTTPS API key (not an SMTP key), verified sender, display name (default `Katuwang`) |
| `RESEND_API_KEY`, `RESEND_FROM` | Resend | HTTPS API key and verified sender (falls back to `MAIL_FROM`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_SECURE`, `MAIL_FROM` | SMTP | Port defaults to 587. Set `SMTP_SECURE=true` for 465 |
| `REQUIRE_SIGNUP_EMAIL_VERIFICATION` | optional | `true` sends a six-digit code on every public signup (expires in 10 min). Existing accounts keep access unless the admin setting `requireEmailVerification` is on |
| `HEALTH_CHECK_SECRET` | for `/api/health` | Bearer token for the uptime check. If unset, every call gets 401 |
| `CERTIFICATE_JOB_SECRET` | optional | Bearer token for an HTTP scheduler calling `/api/internal/certificate-jobs`. Not needed when you run `pnpm certificates:process` |
| `RATE_LIMIT_<RULE>_MAX`, `RATE_LIMIT_<RULE>_WINDOW_SEC`, `RATE_LIMIT_DISABLED` | optional | Rate-limit tuning. The rule names and defaults are listed in `.env.example` and `src/lib/rateLimitRules.ts` |
| `QUEUE_<LANE>_CONCURRENCY`, `_MAX_QUEUED`, `_TIMEOUT_MS`, `QUEUE_DISABLED` | optional | Request-queue tuning for the lanes `PASSWORD`, `REPORT` and `READ` (`src/lib/requestQueue.ts`) |
| `SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD` | seeding | `pnpm seed:super-admin` defaults |
| `SEED_*` | seeding | Only read by seed scripts. Never set them in production |
| `TEST_DATABASE_URL` and `*_TEST_DATABASE_URL` | tests | Integration tests that need a real database. Each one skips if its variable is unset |
| `RENDER`, `RENDER_SERVICE_ID` | set by Render | Make `pnpm build` apply migrations on deploy |

Never commit `.env*` files. They are git-ignored.

## Email

Password-reset and verification mail goes through `src/lib/mail.ts`:

- **Choosing a provider.** If `EMAIL_PROVIDER` is unset, the app uses Brevo when `BREVO_API_KEY` is present, otherwise Resend, otherwise SMTP.
- **No fallback.** The chosen provider never silently falls back to another one.
- **No provider configured.** The app logs that an email would have been sent, which is fine for local development.
- **On Render's free tier**, use Brevo or Resend: they send over HTTPS and work there.
- **Checking delivery.** `[mail] Brevo accepted email` in the logs means Brevo's API accepted the message. It does not mean it reached the inbox: check Brevo's transactional logs for that.
- **Reset response.** The public reset response stays neutral even when sending fails.

Free options that don't need your own domain:
- **Brevo:** verify a single sender address.
- **Gmail:** `smtp.gmail.com:587` with an App Password (needs 2FA).
- **Mailpit** (local only): run `docker run -p 1025:1025 -p 8025:8025 axllent/mailpit`, set `SMTP_HOST=localhost` and `SMTP_PORT=1025`, then read the mail at <http://localhost:8025>.

## Checks before you push

```bash
pnpm exec tsc --noEmit    # typecheck
pnpm lint                 # ESLint
pnpm test                 # Vitest
pnpm docs:check           # broken links in Markdown docs
pnpm build                # production build
```
