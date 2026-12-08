# Docs restructure: fewer files, no stale docs

**Status:** Done (2026-12-08). Approved with the recommended options for §6.1 and §6.2. Decision record: `docs/decisions/0028-docs-layout-diataxis-adrs-changelog.md`. Delete this plan once the change is committed.

**What changed from the plan as executed:**
- **Kept on purpose:**
  - Follow-up (same day, owner approved): `docs/thesis/submissions/` moved to Google Drive (link in `docs/thesis/submissions.md`), and the unrelated `.claude/skills/01–22` security skills were removed.
  - `reference/erd/mmd/`, which was made deliberately the day before.
  - `design/round-2`, because `design/STYLEGUIDE.html`, which `globals.css` cites, uses it.
  - `reference/erd.md`, which stays where the Prisma generator writes it.
- **`docs/features/` was deleted rather than merged** into `roles/`. It was a 2026-10-29 static snapshot, and `roles/` is the maintained reference. Its route inventory is now generated (`pnpm docs:api` → `reference/api.md`).
- **The tag `docs-archive-2026-12` exists locally only.** It is pushed only when the owner says so.

## 1. Problem

Audit of `docs/`, the root Markdown files and other doc-like folders on `docs/erd-dfd-per-modules` @ `f31785c`:

| Measure | Now |
|---|---|
| Tracked files under `docs/` | 200 (11 MB) |
| Markdown/txt docs repo-wide (excl. `.claude/`) | 160 |
| `Changes.md` | 500 KB, 129 parts, one file |
| `docs/backlog/TOTEST.txt` | 122 KB, 239 open `[ ]`, plus many lines already marked `[Good]` |
| `docs/reports/` | 3.3 MB, mostly frozen audit output (CSV, logs, a 1.1 MB `test-cases.md`) |
| `docs/to-submit/` | 3.4 MB of `.pptx`/`.pdf`/`.docx` course deliverables |

What goes wrong:

1. **Five overlapping feature descriptions.** `docs/features/` (10 files, 392 KB, static analysis from 2026-10-29), `docs/roles/` (3 files, 128 KB), `docs/manual/USER-MANUAL.md`, `docs/reference/feature-checklist.md` and `docs/reports/capstone-audit-2026-10-22/feature-inventory.md`. The text drifts as soon as one of them is edited.
2. **Shipped plans stay in `plans/`.** 31 plan files. Over 13 say "DONE", "Shipped" or "implemented", and many have no status line. The index in `docs/README.md` lists only 3 of them.
3. **Diagrams stored several times.** ERD: `reference/erd.md` + `erd.mmd` (generated) + `erd/*.md` + `erd/mmd/*.mmd` (each module twice). Architecture: `architecture.mmd`, `architecture/*.mmd` (3), `architecture-design.html` + `.pdf`. DFD: `dfd/*.md`, `dfd/*-simplified.mmd`, `to-submit/m01-presentation/assets/DFD.md` + PNG/SVG.
4. **Stale facts.**
   - `docs/README.md` lists a `katuwang/` Obsidian folder that doesn't exist.
   - `CLAUDE.md` says the API has "auth, register, tutor, classes". It has 18 groups.
   - `reference/project-overview.md` says "six core modules". The architecture, ERD and DFD docs say seven.
   - `reference/auth-implementation.md` (89 KB) notes that its own schema snippets are out of date.
   - `reference/theme.md` is a retired stub.
   - `plans/super-admin-implementation.md` says "Planning only". Super admin has shipped.
5. **Loose files at the root and in `docs/`.** `CURRICULUM_IMPLEMENTATION.md`, `CURRICULUM_SOURCES.md` (92 KB), `KATUWANG_FINAL_SUBJECT_TOPICS.md`, `QUESTION_BANK.md`, `docs/CERTIFICATION_CATALOG_MIGRATION.md` and `docs/CURRICULUM_SEED_REBUILD.md` don't belong to any section.
6. **Append-only logs that nobody can read.** `Changes.md` and `TOTEST.txt` keep growing. Finished items stay inside them, so finding what is still open means scrolling through hundreds of KB.

## 2. How professional projects keep docs

| Practice | Who uses it | What we take from it |
|---|---|---|
| **Diátaxis** (diataxis.fr): split docs into *tutorials*, *how-to guides*, *reference* and *explanation* | Django, NumPy, Canonical/Ubuntu, Gatsby | One home per kind of doc, so content isn't repeated across folders |
| **ADRs**, Architecture Decision Records (adr.github.io, MADR template): one short numbered file per decision, never rewritten, only superseded | GitHub, AWS, UK GDS, Spotify | Replaces the 30 KB `decisions.md` and the "why" parts of shipped plans |
| **Keep a Changelog** (keepachangelog.com): short user-facing entries grouped by release or month. Detail lives in commits and PRs. | Most OSS projects | Replaces the 500 KB `Changes.md` narrative |
| **Docs-as-code**: docs change in the same PR as the code, are reviewed, and are link-checked and linted in CI (`lychee`, `markdownlint`) | GitLab, Kubernetes, Stripe | Stops new staleness |
| **Generate reference from source** (Prisma ERD generator, route lists from the `src/app/api` tree) | Stripe, Kubernetes API docs | Removes hand-written ERDs and route tables that drift |
| **Delete, don't archive.** Git history *is* the archive. Tag before a big cleanup. | Google eng-practices ("docs rot"), GitLab handbook | Shipped plans, old audits and evidence logs go away |
| **Owner + "last reviewed" date** on every living doc | GitLab handbook, Google | You can see when a page was last checked |

## 3. Target layout

```
README.md            what Katuwang is, quick start, links (short; env vars → docs/guides/setup.md)
CONTRIBUTING.md      workflow rules: branches, commits, changelog, TOTEST, plan files
CHANGELOG.md         Keep-a-Changelog, one line per change, grouped by month
CLAUDE.md / AGENTS.md agent rules only; point to CONTRIBUTING + docs/README
docs/
├── README.md        one-screen index
├── guides/          how-to: setup & env, email providers, seeding & demo accounts,
│                    deployment, running tests, local feature verification
├── manual/          USER-MANUAL.md (end users)
├── reference/
│   ├── roles/       LEARNER / TUTOR / ADMIN  ← merged with docs/features/*
│   ├── api.md       route inventory (generated from src/app/api)
│   ├── data-model/  erd.md (generated) + module ERDs (one copy each, .md only)
│   ├── diagrams/    architecture, dfd, use-case (.mmd source; render on demand)
│   └── curriculum/  the four root CURRICULUM_/QUESTION_BANK files + catalog docs
├── explanation/     project-overview, privacy & anonymity, chatbot, password recovery, assessments
├── decisions/       0001-three-roles.md, 0002-…  (split out of decisions.md)
├── plans/           ACTIVE plans only; delete when shipped
├── testing/         TOTEST.md (open items only), QA ISO 25010 checklist
└── thesis/          thesis.md, literature map, thesis-vs-code audit, feature-checklist
```

About 160 docs become roughly 55–65. Most of the size goes away when the old reports, evidence logs and finished plan files are deleted.

## 4. File-by-file actions

**Delete.** Git history keeps them under tag `docs-archive-2026-12`.
- `docs/archive/**` (already marked as history)
- Shipped plans: `assessments`, `dev-data-factory`, `fixes`, `notification-system-expansion`, `report-generation`, `request-queue`, `subject-topic-management`, `per-chart-analytics-filters`, `landing-page-redesign`, `ui-ux-batch`, `idempotent-seed-fix`, `tutor-card-certified-topics`, `search-results-page`, the `*-unslop` and restyle plans. Before deleting each one, check it against the code, then move any lasting "why" into an ADR.
- `docs/reports/capstone-audit-2026-10-22/**`, `backlog-fixes-2026-10-22/**`, `*-evidence.json`, `*.xlsx`, and the dated audit reports (point-in-time, 2026-10/11)
- `docs/backlog/design-audit-2026-10-22.md`, `portal-design-audit-*.md`
- `docs/reviews/reviews.md` (2026-09-11, superseded by the audits)
- `reference/theme.md` (stub), `reference/erd.mmd` and `erd/mmd/` (duplicates), `architecture-design.html`/`.pdf`, `architecture.mmd` (superseded by `architecture/*`)
- `design/round-1`, `design/round-2` (prototype rounds; the landing direction shipped)

**Merge.**
- `docs/features/02–06` → `reference/roles/*.md`
- `features/08-route-reference.md` → generated `reference/api.md`
- `features/09-caveats` → open items in TOTEST or issues
- `features/01, 07, 10` → delete (overview is covered by `explanation/`; the matrix and coverage list are audit output)
- `decisions.md` → `decisions/NNNN-*.md`
- `auth-implementation.md` → short `explanation/auth.md` (current flow only)
- `prisma/SEED_ACCOUNTS.md` + `plans/defense-demo-seed.md` + `demo-admin-seed.md` → `guides/seeding.md`

**Move out of the repo** (decide in §6): `docs/to-submit/**` binaries and `prisma/question-bank/review.md` (1.4 MB).

**Fix stale facts** listed in §1.4, plus the `CLAUDE.md` project tree and role/API notes.

## 5. Keeping it clean afterwards

1. **One home per fact.** A rule in `CONTRIBUTING.md`: before adding a doc, find where it belongs in the layout above.
2. **Plans are temporary.** When a plan ships, its outcome goes into `CHANGELOG.md`, its "why" into an ADR, and the plan file is deleted.
3. **TOTEST holds open items only.** Once an item is verified `[Good]`, remove it. The changelog entry records that it was checked.
4. **CI checks.** Add `markdownlint` and `lychee` (broken links) to `pnpm lint:docs`, and run it in CI.
5. **Front matter on living docs:** `owner:` and `last_reviewed:`. A doc not reviewed for 60 days gets flagged.

## 6. Decisions needed

1. **Archive method:** delete and tag `docs-archive-2026-12` (recommended), or keep an `archive/` folder.
2. **Changes.md:** freeze it as `docs/history/changes-2025-2026.md` and start a short `CHANGELOG.md` (recommended). This changes the `CLAUDE.md` rule "All changes must be logged on Changes.md".
3. **Course deliverables (`docs/to-submit/`, 3.4 MB of binaries):** move to Google Drive and link them (recommended), or keep them in the repo.
4. **`.claude/skills/01–22` security skills (1.7 MB):** these are unrelated to Katuwang. Remove them from the repo?

## 7. Execution order (after approval)

1. Tag `docs-archive-2026-12`.
2. Deletions (§4).
3. Moves and merges.
4. Fix stale facts.
5. Rewrite `docs/README.md`, `README.md`, `CONTRIBUTING.md`, `CLAUDE.md` pointers.
6. Run a link check over all Markdown and fix broken links.
7. Log it in Changes.md or CHANGELOG.md.
8. Commit only when told.
