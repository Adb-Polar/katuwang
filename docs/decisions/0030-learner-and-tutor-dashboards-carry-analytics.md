# 0030. Learner and tutor dashboards carry analytics

- **Date:** 2026-12-08
- **Status:** Accepted

**Decision:** The learner (`/learner`) and tutor (`/tutor`) home pages are named "Dashboard" and
mix the week's schedule with analytics. Learners see their own pre→post scores by topic (with a
subject filter), topics to review (latest score under 75%) and monthly activity. Tutors see learner
gain by topic, the questions learners miss most, enrollment trend, classes by status, seats filled
and weekly hours taught.

**Layout (2026-12-10):** header with the main actions as buttons (no Quick actions card) → four
number tiles → two independent column stacks, so a short card never leaves a gap beside a tall
one: left = this week, then the pre→post dot chart by topic; right = what needs attention (topics
to review / worth re-teaching), then side cards (activity and certificates / your classes) →
(tutor) enrollment and hours trends. On phones the left column comes first, in DOM order (no CSS
`order`, so keyboard and screen-reader order match what is shown). Pre→post is a dot chart
(`DumbbellChart`), not grouped bars, so the gain reads directly.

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
