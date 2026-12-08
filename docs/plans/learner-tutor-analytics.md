# Learner and tutor dashboard analytics

**Status:** Built 2026-12-08 on `claude/zen-wozniak-4gdblo` (branched from `fix/bug-batch-2026-12-07`).
**Decision record:** [ADR 0030](../decisions/0030-learner-and-tutor-dashboards-carry-analytics.md).

## Why

Thesis Objective 4 promises a dashboard for students and tutors. The learner and tutor home pages
were named "Overview" and only showed counts and the week's sessions, so they read as summaries,
not analytics. This adds aggregate and trend views to both home pages and renames them "Dashboard".

## Scope

No schema change. Everything is computed on request from tables that already exist
(`class_enrollments`, `class_sessions`, `session_tests`, `session_test_attempts`,
`session_test_attempt_items`, `tutor_classes`).

### Learner (`/learner`)

1. **Average score by subject and by topic.** Average pre-test, post-test and gain
   (post − pre, paired sessions only). Grouped bar charts with a data table.
2. **Topics to review.** Topics whose most recent score (post-test, or pre-test if no post-test)
   is under 75%, DepEd's passing mark. Lowest first, at most 5. Each has a "Find a class" link
   that opens Browse Classes pre-filtered to that subject and topic.
3. **Activity by month (last 6 months).** Completed sessions of classes the learner was enrolled in
   at the time, and classes joined. Attendance is not recorded, so this is "sessions held", not
   "sessions attended".

### Tutor (`/tutor`)

1. **Learner gain by topic.** Average pre, post and gain per subject + topic across all the tutor's
   session tests, over learners who took both tests.
2. **Questions learners miss most.** Lowest post-test correct rate per question (with the pre-test
   rate beside it). At most 5.
3. **Class and enrollment trends.** Joins and withdrawals per month (last 6 months), classes by
   status, and seats filled for each running class.
5. **Workload.** Hours taught per week over the last 8 weeks (completed sessions only).

Item 4 (demand vs supply) was not requested.

## Privacy and small numbers

- Learner analytics use only the learner's own scores: no class average, no tutor identity
  (same rule as `/learner/progress`).
- Tutor analytics are counts and averages only; no learner ID appears. A topic's averages, and a
  question's rates, are shown only once at least **3** data points exist (`MIN_SAMPLE`); below that
  the table says "Not enough data". Tutors can already see per-learner scores on each session, so
  the threshold is about reliability rather than exposure.

## Files

- `src/lib/analytics/buckets.ts`: month and Monday-week buckets in school time (UTC+8).
- `src/lib/analytics/constants.ts`: `WEAK_SCORE_THRESHOLD` (75) and `MIN_SAMPLE` (3).
- `src/lib/analytics/learner.ts`: `getLearnerAnalytics` + pure builders.
- `src/lib/analytics/tutor.ts`: `getTutorAnalytics` (one query over the tutor's classes) + pure builders.
- `src/components/learner/LearnerAnalytics.tsx`, `src/components/tutor/TutorAnalytics.tsx`: charts,
  reusing `src/components/charts`.
- `src/components/charts/GainBadge.tsx`: the `.kt-delta` gain badge.
- `src/app/{learner,tutor}/page.tsx`: title "Dashboard"; analytics section under the week.
- `src/app/{learner,tutor}/layout.tsx`: sidebar "Overview" → "Dashboard".
- `src/components/learner/ClassBrowser.tsx`, `src/app/learner/classes/page.tsx`:
  `?subject=&topic=` pre-fill the filters.

## Tests

- `src/lib/analytics/__tests__/{buckets,learner,tutor}.test.ts`: builders, thresholds, time buckets.
- `src/app/{learner,tutor}/__tests__/page.test.tsx`: analytics render after the week; loader called
  with the tutor's own profile.
- `src/components/learner/__tests__/ClassBrowser.test.tsx`: pre-filled filters.

## Not done

- Attendance and session ratings would need new tables (schema change, needs approval).
- No date-range filter on these charts; the admin dashboard has one.
