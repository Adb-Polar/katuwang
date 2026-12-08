# 0012. Session pre/post-tests: one question set served twice, not two separate tests

- **Date:** 2026-09-10
- **Status:** Accepted

**Decision:** A `SessionTest` holds a single ordered `SessionTestQuestion[]`.
Learners take that *same* question set twice — once as a `PRE` attempt,
once as a `POST` attempt — via `SessionTestAttempt.kind`. There are no
separate PRE/POST question sets and no `kind` field on the test itself.

**Why:** `kind` living on the attempt (not the test) means `position` refers
to the identical question in both runs, which is what makes a per-question
pre→post delta ("did learners get Q3 right more often after the session?")
meaningful — comparing two independently-authored question sets wouldn't be.

**Implication for agents:**
- `pickQuestionIds()` (`src/lib/assessmentPicker.ts`, used by the tutor
  certification quiz) is **not** wired into session tests — a tutor builds a
  session test's question set manually (bank + self-authored questions), it
  is never auto-picked. Don't assume the two systems share a selection path.
- Every `AssessmentQuestion` query outside the certification-quiz/admin-bank
  path must filter `origin: "BANK"` (or intentionally not, with a comment) —
  see §5 of the plan. A tutor's self-authored (`origin: "TUTOR"`) questions
  must never leak into the certification quiz pool or another tutor's bank
  view.
- The full build (schema, backend, tutor/learner/admin UI, seed data) landed
  directly on `main` in one continuous effort (`Changes.md` Part 29, phases
  0–7) — there is no separate unmerged branch for this feature any more.
