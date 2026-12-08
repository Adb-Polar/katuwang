# 0002. Topic-requests-v2 rollout caused local dev-DB drift cleanup

- **Date:** 2026-09-03
- **Status:** Accepted

**What happened:** while implementing `docs/plans/topic-requests-v2.md`, the
build agent found the shared local dev database (`katuwang_db`) had drift
from the `class-pre-post-tests` branch above — its `ClassTest*` tables and
two `assessment_questions` columns had been applied directly to the DB
outside a tracked migration on `main`. Reconciling schema drift via
`prisma migrate diff` against `main`'s `schema.prisma` **dropped those 4
stray tables and 2 stray columns** from the live local DB as a side effect.

**Why this is not data loss:** that branch's code and its own migration file
are untouched in git — checking it out and running `prisma migrate deploy`
+ reseeding fully restores the schema. Only ephemeral local dev/test data in
those tables was lost, not anything committed.

**Why this note exists:** the project owner said "acknowledge and move on"
when this was reported (2026-09-03), i.e. no action needed — but a DB
schema change of that shape (dropping tables outside the plan being
executed) should be confirmed with a human *before* it happens, not reported
after. If you find drift like this again, stop and ask rather than
resolving it unilaterally, even mid-task.
