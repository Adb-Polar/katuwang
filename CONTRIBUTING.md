# Contributing

Coding conventions (RBAC, Zod, Prisma, anonymity, UI tokens, tests) are in [CLAUDE.md](CLAUDE.md). This file covers workflow and documentation.

## Workflow

1. **Branches.** Branch off `develop` with a prefix: `feat/`, `fix/`, `docs/` or `test/`.
2. **Plans.** Bigger changes get a plan in `docs/plans/<name>.md` first.
3. **Checks before committing:**
   - `pnpm exec tsc --noEmit`
   - `pnpm lint`
   - `pnpm test`
   - `pnpm docs:check`
   - `pnpm build` for anything that touches routing or config
4. **Changelog.** Add one line to [CHANGELOG.md](CHANGELOG.md) under the current month, saying what changed. Put the details (files, checks, reasoning) in the commit message.
5. **Manual tests.** If something needs checking by hand (a UI flow, a redirect, a permission edge case), add a `[ ]` line to [docs/backlog/TOTEST.txt](docs/backlog/TOTEST.txt). Once it is verified, delete the line.
6. **Database changes need the owner's review first**, and tables stay in 3NF. Commit once the change works and tsc, lint and tests pass.

## Where docs go

The layout follows [Diátaxis](https://diataxis.fr/): each kind of doc has one home, and a fact is written down once, then linked from everywhere else.

| You are writing… | Put it in |
|---|---|
| Steps to get something done (set up, deploy, seed) | `docs/guides/` |
| What a role can do, routes, data model, curriculum data | `docs/reference/` |
| How and why a part of the system works | `docs/explanation/` |
| A decision, especially one that departs from the thesis | `docs/decisions/NNNN-title.md` (ADR, template in its README) |
| Work you are about to do | `docs/plans/` (delete it when it ships) |
| Help for end users | `docs/manual/USER-MANUAL.md` |
| Thesis material | `docs/thesis/` (binaries such as slides and PDFs go in the Drive folder linked from `docs/thesis/submissions.md`, not in git) |

Rules:

- **Update docs in the same change as the code.** If you change a role's behaviour, update `docs/reference/roles/<ROLE>.md`. If you add or move a route, run `pnpm docs:api`.
- **Generated files are never edited by hand:**
  - `docs/reference/api.md` (`pnpm docs:api`)
  - `docs/reference/erd.md` (`npx prisma generate`)
  - `docs/reference/curriculum/CURRICULUM_SOURCES.md` and `KATUWANG_FINAL_SUBJECT_TOPICS.md` (`pnpm curriculum:docs`)
- **Don't keep dead docs.** Shipped plans, one-off audits, test logs and evidence dumps are deleted. Git history is the archive. Before a large cleanup, tag the last commit that still has the files (the 2026-12 cleanup's tag is `docs-archive-2026-12`).
- **Don't add dated snapshot copies** of a living doc (`*-2026-10-22.md`). Edit the living doc instead.
- Use relative Markdown links so `pnpm docs:check` can catch broken ones.
