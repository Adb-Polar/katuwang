# 0007. Grade level is self-service on the profile page

- **Date:** 2026-09-06
- **Status:** Superseded by [0029](0029-grade-level-changes-need-admin-approval.md) on 2026-12-08: grade changes now need admin approval; section is still self-service.

**Decision:** A learner or tutor can change their own **grade level** (and
section) from `/{role}/profile`. `PATCH /api/{learner,tutor}/profile` accepts
`gradeLevel` (`z.nativeEnum(GradeLevel)`), and `ProfileEditForm` exposes it as
a `<select>`.

**Earlier note said otherwise:** `CLAUDE.md` and the profile copy said "Name,
email, and grade level changes require an administrator." Name and email still
do; grade level no longer does.

**Why:** Sept 5 review item 7 — students advance a grade every year and there
was no self-service path, forcing an admin ticket for a routine change. Real
name / email stay admin-only because they are the double-blind identity anchor.

**Implication for agents:** Treat `gradeLevel` + `section` as user-editable
profile fields. Only `firstName` / `lastName` / `email` require an admin route.
