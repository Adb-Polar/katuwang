# 0028. Docs layout: Diátaxis folders, ADRs, short changelog

- **Date:** 2026-12-08
- **Status:** Accepted

**Decision:**
- Docs are grouped by kind: `guides/`, `reference/`, `explanation/`, `decisions/`, `plans/`, `testing/`, `thesis/`, `manual/`.
- Decisions are numbered ADRs, replacing `decisions.md`.
- `Changes.md` is frozen as `docs/history/changes-2026.md`. New changes are logged as one line each in `CHANGELOG.md`.
- Shipped plans, point-in-time audits and evidence logs are deleted rather than archived. Git tag `docs-archive-2026-12` (commit `f31785c`) marks the last commit that still has them.

**Why:** Requested by the project owner on 2026-12-08. The repo had 200 files under `docs/`, the same features were described in five places, there were 31 plan files (most already shipped), and `Changes.md` had grown to 500 KB. This made the docs hard to navigate and let them go stale. The full audit was in the plan `docs/plans/docs-restructure.md`, deleted once shipped (git history).

**Implication for agents:** Follow `CONTRIBUTING.md` § "Where docs go". Delete a plan when it ships. Never append to `docs/history/`. Don't hand-edit generated files (`reference/api.md`, `reference/erd.md`, the two generated curriculum files). Run `pnpm docs:check` before finishing.
