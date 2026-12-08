# 0022. Tutor grade level and section are shown to learners

- **Date:** 2026-11-26
- **Status:** Accepted

**Decision:** The learner-facing tutor profile and the Find Tutors cards always show the
tutor's grade level and section, plus certified subjects, classes offered, sessions
completed and "tutor since". Before this, section was shown only while `showTutorRealNames`
was on.

**Thesis text says otherwise:** double-blind anonymity (RA 10173) — peers see each other by
anonymous ID only; CLAUDE.md says peer-facing queries "should only select `id` and
`anonymousId`".

**Why:** Requested by the project owner on 2026-11-26 ("display the necessary information of
tutors… like their section grade level"). The risk that grade + section can narrow down who
a tutor is was raised and the owner chose to include section anyway.

**Implication for agents:** Grade level and section are allowed in learner-facing tutor
data. Real name, email, contact info, LRN and adviser name are still never exposed; names
remain behind `showTutorRealNames`. Add new tutor-facing-to-learner fields through
`src/lib/tutorPublicFacts.ts`, not ad hoc.
