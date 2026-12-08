# 0027. Suspended or banned tutors' classes are hidden from learners

- **Date:** 2026-11-30
- **Status:** Accepted

**What:** A class is only browsable, matchable (Auto Match and the chatbot) and enrollable while its tutor's
account is ACTIVE. `ACTIVE_TUTOR_WHERE` in `src/lib/classQueries.ts` filters browse and matching; the enroll
route returns 403 "This class is not available for enrollment." Learners already enrolled still see the class
under My Classes. Nothing is changed on the class itself, so reinstating the tutor brings it back.

**Why:** Suspending a user only changed the user row, so their scheduled classes stayed open to new learners
(found in the 2026-11-30 Auto Match review). The thesis doesn't cover this case.

**Implication for agents:** Don't add a tutor-*grade* filter to these queries (learner discovery is any-grade);
the `tutorProfile` key in the browse `where` is the account-status filter only, and tests assert exactly that.
