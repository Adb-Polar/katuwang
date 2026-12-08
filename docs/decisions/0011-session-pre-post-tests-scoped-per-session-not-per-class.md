# 0011. Session pre/post-tests: scoped per session, not per class

- **Date:** 2026-09-10
- **Status:** Accepted

**Decision:** The pre/post-test assessment (thesis module 4) is scoped to one
`SessionTest` per `ClassSession`, not per `TutorClass`. A class with 5
sessions can carry 5 independent tests, each gated to that specific
session's lifecycle (pre-test opens once published; post-test opens when the
tutor posts it on that session's test).

**Thesis text says otherwise (implicitly):** the thesis and the first
implementation attempt (an unmerged branch, `class-pre-post-tests`, commit
`1b6662c`) both modeled one PRE test + one POST test per class, covering the
whole class regardless of how many sessions it ran. That branch is now
superseded and safe to delete — its schema (`ClassTest`/`ClassTestQuestion`/
`ClassTestAttempt(+Item)`) and its migration
(`prisma/migrations/20260902081727_class_pre_post_tests/`) were never applied
to `main` and should not be resurrected.

**Why:** a single class-wide pre/post pair can't attribute a score change to
any particular session's material — with several sessions between the two
runs, "what caused the gain" is unrecoverable. Per-session scoping makes the
diagnostic meaningful: the pre-test measures readiness for *that* session's
topic, the post-test measures retention right after *that* session.

**Implication for agents:** don't look for `ClassTest*` models or
class-level test routes — they don't exist on `main`. The real models are
`SessionTest` / `SessionTestQuestion` / `SessionTestAttempt(+Item)`
(`prisma/schema.prisma`), one `SessionTest` per `sessionId` (unique). See
`docs/plans/assessments.md` for the full re-graining rationale.
