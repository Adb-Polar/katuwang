# Katuwang

**Katuwang** (Tagalog for *"helper"* / *"partner"*) is a free, web-based peer
tutoring management platform built for **Taysan Resettlement Integrated
School (TRIS)** in Legazpi City, Albay, a school serving Grades 7–12. It
connects student tutors with student learners so peer academic support can be
organized and moderated instead of ad hoc, under a strict double-blind
anonymity model (RA 10173 compliance).

This is an undergraduate capstone project (Bicol University, BS Information
Technology).

## Tech stack

Next.js 16 (App Router) + TypeScript, Tailwind CSS 4 + DaisyUI 5,
NextAuth.js 4, Prisma 7 on MariaDB/MySQL, Zod 4, Vitest 4. Package manager:
**pnpm**.

## Quick start

```bash
pnpm install
cp .env.example .env      # fill in DATABASE_URL, NEXTAUTH_URL, NEXTAUTH_SECRET
npx prisma db push
pnpm seed                 # researched Grade 7–12 subject/topic catalog
pnpm dev                  # http://localhost:3000
```

Environment variables, email providers and the full command list:
[docs/guides/setup.md](docs/guides/setup.md). Demo accounts and other seeds:
[docs/guides/seeding.md](docs/guides/seeding.md).

## Status

All six thesis modules are built and working, plus a shared Curriculum Catalog:
- User Management
- Session Management
- Tutor Matching
- Assessment (tutor certification and learner pre-tests and post-tests)
- Chatbot Assistant (deterministic, no LLM)
- Analytics & Administration
- Curriculum Catalog

Thesis-vs-build status per module:
[docs/thesis/feature-checklist.md](docs/thesis/feature-checklist.md).

## Documentation

| Where | What |
|---|---|
| [docs/README.md](docs/README.md) | Docs index. Start here |
| [docs/explanation/project-overview.md](docs/explanation/project-overview.md) | What Katuwang is and why: roles, privacy mandate, modules |
| [docs/reference/roles/](docs/reference/roles/) | Per-role features and API (Learner, Tutor, Admin) |
| [docs/decisions/](docs/decisions/) | Architecture decision records, including where the app diverges from the thesis |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Workflow: branches, changelog, plans, manual tests |
| [CHANGELOG.md](CHANGELOG.md) | What changed, by month |
| [CLAUDE.md](CLAUDE.md) | Coding conventions (for people and AI assistants) |
