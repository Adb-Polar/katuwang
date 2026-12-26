# 0029. Grade-level changes need admin approval

- **Date:** 2026-12-08
- **Status:** Accepted. Supersedes [0007](0007-grade-level-is-self-service-on-the-profile-page.md).

**Decision:** Learners and tutors can no longer change their own grade level. On the profile edit page they send a request (new grade plus an optional reason). An admin approves or rejects it at `/admin/grade-changes`, and only an approval changes `User.gradeLevel`. Section stays self-service.

- A request is stored in `GradeLevelChangeRequest` (`grade_level_change_requests`): requester, `fromGrade` (the grade at request time, kept as history), `toGrade`, reason, status `PENDING | APPROVED | REJECTED | CANCELLED`, reviewer, note and timestamps. The table is in 3NF; nothing else in the schema changed.
- One pending request per user, enforced in the API under a row lock.
- Every decision is audited and notifies the student. A new request notifies every active admin and super admin.
- Existing enrollments are not touched when a grade changes.

**Why:** Reported by the project owner on 2026-12-07. A free grade edit could be abused, for example by a tutor raising their grade to teach older learners, or by a student moving to another grade's classes and matches. Students still move up a grade every year, so the change stays one click away for them; it just goes through an admin, the same way registrations do.

**Thesis:** The thesis's user management module covers "profile management" but does not say who may change a student's grade level, so this decision doesn't contradict it. It reverses the app's own earlier choice in 0007.
