# 0030. Learner and tutor dashboards carry analytics

- **Date:** 2026-12-08
- **Status:** Accepted

**Decision:** The learner (`/learner`) and tutor (`/tutor`) home pages are named "Dashboard" and
show analytics under the week's sessions. Learners see their own average scores by subject and
topic, topics to review (latest score under 75%) and monthly activity. Tutors see learner gain by
topic, the questions learners miss most, enrollment trend, classes by status, seats filled and
weekly hours taught. Plan: [docs/plans/learner-tutor-analytics.md](../plans/learner-tutor-analytics.md).

**Why:** Project owner, 2026-12-08. Thesis Objective 4 promises a dashboard for students and
tutors; the thesis's Analytics Dashboard Module (§4.4) describes only the administrator's.

**Rules:**
- Learner analytics use only the learner's own scores (no class or cohort average, no tutor
  identity), like `/learner/progress`.
- Tutor analytics show counts and averages only, never a learner ID. An average or rate needs at
  least 3 data points (`MIN_SAMPLE` in `src/lib/analytics/constants.ts`).
- No schema change: attendance is not recorded, so learner activity counts sessions *held* while
  enrolled.

**Implication for agents:** This extends [ADR 0024](0024-analytics-lives-on-the-admin-dashboard.md)
to the other two portals: analytics live on each portal's dashboard, not on a separate page. Do not
add a learner or tutor "analytics" page or put class averages in front of learners.
