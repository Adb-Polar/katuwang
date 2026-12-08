# 0003. Notification system — scoped out of the 2026-09-04 expansion

- **Date:** 2026-09-04
- **Status:** Accepted

The notification expansion (Changes.md Part 18) deliberately did **not** build:

- **Session reminders** ("your class starts in 1h") — needs a scheduler /
  cron / queue. The app has no such infrastructure (no polling, no SSE, no
  background jobs) and no request-driven trigger point.
- **Assessment-unlocked** ("a topic you requested now has enough questions")
  — fires as a side effect of an admin adding bank questions over time, not
  from a single request. The narrower `QUESTION_REQUEST_RESOLVED` (admin
  explicitly resolves the tutor's request) covers the realistic case.
- **Declined-registration `REGISTRATION_REJECTED` notification** — still not
  written: a declined applicant now has status `DECLINED` (Changes.md Part 22,
  not `BANNED`) and still can't sign in to see an in-app row. The decline
  reason instead reaches them on the `/account-declined` screen, which is what
  the need actually was — so no notification is planned.

These are infrastructure gaps, not thesis divergences — no scope was cut
against the spec.
