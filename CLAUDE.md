# Katuwang — Developer & AI Assistant Guide

**Katuwang** (Tagalog for *"helper"* / *"partner"*) is a specialized web-based peer tutoring and academic mentoring platform engineered for Junior and Senior High School students (Grades 7–12) within the Philippine K-12 educational framework.

---
### 📚 Context & Reference Docs — read before assuming scope

- **Start with [`docs/explanation/project-overview.md`](docs/explanation/project-overview.md)** for domain/business context (what Katuwang is, TRIS background, the 3 roles, the RA 10173 double-blind anonymity mandate, the six thesis modules plus the shared curriculum catalog, domain vocabulary). It's the digest of the full capstone thesis at `docs/thesis/thesis.md` — that file is ~450KB; do not read it wholesale, use targeted `grep`/offset reads if you need the source text.
- **Check [`docs/decisions/`](docs/decisions/README.md) before flagging anything as a "missing feature."** The thesis doc is a historical proposal snapshot, not a live spec — the running app has deliberately diverged from it in places (e.g. 3 roles only, no "Teacher Moderator"). These numbered decision records (ADRs) are the authoritative record of those divergences and win over the thesis text when they conflict.
- **[`docs/thesis/feature-checklist.md`](docs/thesis/feature-checklist.md)** tracks thesis-spec vs. actual build status per module — update it when a module's status changes.
- **[`docs/reference/roles/{LEARNER,TUTOR,ADMIN}.md`](docs/reference/roles/)** are the per-role feature + API reference — check the relevant one before building/changing anything in that role's portal. [`docs/reference/api.md`](docs/reference/api.md) lists every route (generated — run `pnpm docs:api`, don't hand-edit).
- **[`docs/README.md`](docs/README.md)** indexes everything else; **[`CONTRIBUTING.md`](CONTRIBUTING.md)** says where a new doc belongs.

### Warning
- DO NOT NAME ANY BRANCH claude/* use meaningfull names
- Before doing task check if you are in the right branch check if the branch youre in is not too far behind if not instructed where to do the task ask if first before proceeding with the task 
- database modification must be reviewed first
- tables should be normalize 3NF
- every plan should be written on /docs/plans/{plan overview name}.md — and **deleted once it ships** (its outcome goes in `CHANGELOG.md`, any lasting "why" in a decision record). `docs/plans/` holds active plans only.
- All changes must be logged in `CHANGELOG.md`: one line under the current month saying what changed. Details (files, checks, reasoning) go in the commit message. `docs/history/changes-2026.md` is the frozen old `Changes.md` — never append to it.
- When a `docs/backlog/TODO.txt` item is finished, **delete** its lines from `docs/backlog/TODO.txt` — do not leave it in place annotated with "DONE". The CHANGELOG entry is the permanent record.
- Every change must also update `docs/backlog/TOTEST.txt`: add a `[ ]` line for anything that needs manual/in-app verification (something tests don't cover — a UI flow, a redirect, a schedule/permission edge case). When an item is verified, **remove** it (TOTEST holds open items only). Skip only for pure docs changes.
- When a decision diverges from the thesis reference doc (a role, a feature, a scope cut), add a decision record in `docs/decisions/` (template in its README) and update `docs/thesis/feature-checklist.md` in the same change — don't let them go stale
- Docs follow [`CONTRIBUTING.md`](CONTRIBUTING.md): one home per fact, update docs in the same change as the code, run `pnpm docs:check` (and `pnpm docs:api` when routes change).
- Commit when a feature is implemented, no errors ,test passed and 100% working
## 🚀 Common Commands

This project uses **pnpm** as its package manager.

```bash
# Development server (runs on http://localhost:3000)
pnpm dev

# Typechecking
pnpm exec tsc --noEmit

# Linting (Next.js 16 flat config)
pnpm lint

# Running tests (Vitest)
pnpm test          # Run all tests once
pnpm test:watch    # Run tests in watch mode

# Production build
pnpm build
pnpm start

# Prisma / Database
npx prisma generate                       # Generate Prisma client
npx prisma db push                        # Sync schema with database
npx prisma migrate dev --name <name>      # Create and apply migrations
npx prisma studio                         # Open database GUI
pnpm exec tsx prisma/seed.ts              # Run database seeder
```

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose / Role |
|---|---|---|
| **Framework** | Next.js 16 (App Router) | Monolithic full-stack application (RSC + Client Components) |
| **Language** | TypeScript 5 | Strict static typing across models, validations, and APIs |
| **UI & Styling** | Tailwind CSS 4 + DaisyUI 5 | Component styling using OKLCH color theme and semantic classes |
| **Icons** | Lucide React | Clean icon set for actions, status badges, and navigation |
| **Authentication** | NextAuth.js 4 | Credentials provider with JWT session strategy (`src/lib/auth.ts`) |
| **Database & ORM** | MariaDB / MySQL + Prisma 7 | Schema modeling, migrations, `@prisma/adapter-mariadb` |
| **Validation** | Zod 4 | Runtime request body validation and discriminated unions |
| **Testing** | Vitest 4 | Unit and API route integration tests |

---

## 📂 Project Structure

```
katuwang/
├── prisma/
│   ├── schema.prisma         # Prisma data models & enums
│   ├── migrations/           # SQL schema migrations
│   └── seed.ts               # Database seeding script
├── src/
│   ├── app/                  # Next.js App Router (pages & route handlers)
│   │   ├── api/              # Route Handlers, 18 groups — full list in docs/reference/api.md
│   │   ├── admin/            # Administrator portal (/admin/**)
│   │   ├── tutor/            # Student Tutor portal (/tutor/**)
│   │   ├── learner/          # Student Learner portal (/learner/**)
│   │   ├── dashboard/        # Smart role dispatcher (redirects to dedicated portal)
│   │   ├── login/, register/, forgot-password/, reset-password/,
│   │   │   verify-email/     # Public auth flow pages
│   │   ├── dev/               # Dev-only test-data factory + quick-login (404s in prod)
│   │   ├── logout/, contact/, privacy-policy/, unauthorized/, account-declined/,
│   │   │   account-unverified/, pending-approval/  # Public, static and status pages
│   │   ├── page.tsx          # Public landing page
│   │   ├── globals.css       # Tailwind 4 & DaisyUI 5 theme definition (source of truth for colors)
│   │   └── layout.tsx        # Root application layout
│   ├── components/           # Reusable UI components
│   │   ├── auth/             # LoginForm, RegisterForm, VerifyEmailForm, password-reset forms
│   │   ├── admin/            # User/class moderation tables, reports, settings, chatbot review
│   │   ├── tutor/            # ClassManagement, session/test builders, assessments, roster modals
│   │   ├── learner/          # ClassBrowser, TutorBrowser, reports, progress views
│   │   ├── chatbot/          # ChatWidget, ChatMessage (per-portal assistant)
│   │   ├── notifications/    # NotificationBell, NotificationList
│   │   ├── dev/              # DevDataFactory (dev-only)
│   │   ├── profile/          # ProfileView, picture upload, recovery email, account deletion
│   │   ├── certificates/     # Learner/admin completion-certificate lists
│   │   ├── landing/, public/ # Landing page and shared public-page shell
│   │   ├── charts/, reports/ # Analytics charts and PDF/CSV report UI
│   │   ├── ui/, layout/      # Shared primitives and portal shell
│   │   └── providers/        # SessionProvider and client context wrappers
│   ├── lib/                  # Shared backend utilities and configurations
│   │   ├── auth.ts           # NextAuth configuration and callbacks
│   │   ├── serverSession.ts  # getActiveServerSession() — live account check for every API route
│   │   ├── permissions.ts    # isAdminRole / isSuperAdminRole / requireSuperAdminSession
│   │   ├── prisma.ts         # Singleton Prisma MariaDB client
│   │   ├── idGenerator.ts    # Concurrency-safe sequential anonymous ID generator
│   │   ├── matching.ts       # rankMatches() — tutor/class matching algorithm
│   │   ├── notifications.ts  # notify()/notifyMany() — DB-backed notification helpers
│   │   ├── settings.ts       # PlatformSetting reads (getSetting/getAssessmentConfig)
│   │   ├── subjects.ts       # Subject/Topic catalogue reads (subjectExists/topicExists)
│   │   ├── auditLog.ts       # Admin moderation audit-log helpers
│   │   ├── mail.ts           # Brevo / Resend (HTTPS) or SMTP sender; logs instead when unconfigured
│   │   ├── chatbot/          # Deterministic intent classifier + FAQ + recommend engine
│   │   └── validations/      # Zod validation schemas (auth, classes, assessment, chatbot, …)
│   ├── proxy.ts              # Page route guards (RBAC) + device cookie; skips /api
│   └── types/                # Ambient and custom TypeScript type declarations
└── vitest.config.ts          # Vitest configuration with tsconfig paths
```

---

## 🔐 User Roles & Route Permissions

The system supports three roles. The `Role` enum in Prisma also has `SUPER_ADMIN`: an `ADMIN` tier with extra powers (admin accounts, audit log, catalog migration), not a separate portal. See `docs/reference/roles/ADMIN.md`.

1. **`STUDENT_LEARNER`** ➔ Access to `/learner`: browse/enroll/unenroll in classes, get matched to tutors or post a topic (class) request, take per-session pre/post-tests, report a tutor/class, use the chatbot.
2. **`STUDENT_TUTOR`** ➔ Access to `/tutor`: apply for subjects, take topic-certification quizzes, create/manage classes and sessions, build session pre/post-tests, accept topic requests, appeal class moderation.
3. **`ADMIN`** (and **`SUPER_ADMIN`**) ➔ Access to `/admin`: manage users/registrations, moderate classes and abuse reports, maintain the subject/topic catalogue and question bank, review certifications, configure platform settings, view analytics and the audit log.

See `docs/reference/roles/{LEARNER,TUTOR,ADMIN}.md` for the full feature + API reference per role.

- Page routes are guarded by `src/proxy.ts` (NextAuth `withAuth`); the proxy skips `/api`, so every API route checks the session and role itself (`getActiveServerSession()`).
- `/dashboard` acts as an automated dispatcher that resolves the user's session role and redirects them to their respective portal.

---

## 📋 Core Conventions & Development Guidelines

### 1. Student Privacy by Design (RA 10173 Compliance)
- **Double-blind Anonymity**: Learners and Tutors must never see each other's real names, emails, or personal contact info across peer boundaries.
- **Anonymous IDs**: Every user has a unique sequential ID (`STU-XXXX` for learners, `TUT-XXXX` for tutors, `ADM-XXXX` for admins).
- **ID Generation**: Always use `generateAnonymousId("TUTOR" | "LEARNER" | "ADMIN")` from `@/lib/idGenerator.ts`, which atomically increments the `IdCounter` table to prevent race conditions.
- Peer-facing queries and API responses should only select `id` and `anonymousId`.

### 2. Next.js 16 & React 19 Conventions
- Keep page components (`src/app/**/page.tsx`) lean Server Components. Fetch session/initial server data there, and delegate complex client state/interaction to components marked with `"use client"` in `src/components/`.
- Use Next.js 16 App Router patterns. Reference `node_modules/next/dist/docs/` when verifying any breaking API changes.

### 3. API Route Handlers (`src/app/api/**/route.ts`)
- **Authentication & RBAC**: Always verify session and required role using `getActiveServerSession()` from `@/lib/serverSession` (it re-reads the account, so suspended/banned/role-changed users are refused). Admin routes use `isAdminRole()`; super-admin routes use `requireSuperAdminSession()` (`@/lib/permissions`). Details: `docs/explanation/auth.md`.
  ```ts
  const session = await getActiveServerSession();
  if (!session || session.user.role !== "STUDENT_TUTOR") {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  ```
- **Input Validation**: Validate incoming request JSON with Zod schemas (`src/lib/validations/`). Return `400` with the first validation error message if parsing fails.
- **Response Format**:
  - Errors: Return `{ error: string }` with appropriate status code (`400`, `401`, `403`, `404`, `409`, `500`).
  - Success: Return payload directly or `{ message: string, ... }` with status `200` or `201`.
  - Log server errors to `console.error` and return `{ error: "An unexpected error occurred. Please try again." }` (500).

### 4. Database Access (Prisma ORM)
- Always import the singleton instance: `import { prisma } from "@/lib/prisma"`.
- Wrap multi-table dependent operations in `prisma.$transaction(async (tx) => { ... })`.
- Ensure compound unique queries use generated key names (e.g. `where: { classId_learnerId: { classId, learnerId } }`).

### 5. UI Design & Styling (DaisyUI 5 + Tailwind 4)
- Adhere to the theme tokens defined in `src/app/globals.css` (OKLCH light palette: `bg-base-100`, `bg-base-200`, `text-base-content`, `btn-primary`, `btn-neutral`, `badge-success`, etc.).
- Use DaisyUI semantic components (`btn`, `badge`, `card`, `modal`, `tabs`, `table`, `alert`) instead of crafting bespoke custom styles.
- Maintain responsive, accessible layouts with standard Tailwind utility classes.

### 6. Testing Patterns (Vitest)
- Place unit and route tests in `__tests__/` subdirectories matching the source file name (e.g. `src/app/api/classes/__tests__/route.test.ts`).
- Mock `@/lib/prisma` with `vi.hoisted` and mock `@/lib/serverSession`'s `getActiveServerSession`.
- Test positive flows, validation errors (400), authentication/authorization guards (401/403), business rule conflicts (409), and 500 error resilience.
