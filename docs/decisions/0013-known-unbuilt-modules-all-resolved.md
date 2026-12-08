# 0013. Known unbuilt modules — all resolved

- **Date:** 2026-09-10
- **Status:** Accepted

There are no thesis modules left unbuilt. This section previously tracked two
pending items; both have shipped:

- **Chatbot Assistant** — built 2026-09-04 (see the dated section below).
- **Learner pre-test / post-test assessment** — built 2026-09-05, Changes.md
  Part 29. `SessionTest` / `SessionTestQuestion` / `SessionTestAttempt(+Item)`,
  one test per `ClassSession`, served twice via `SessionTestAttempt.kind`, with
  pre→post score-gain reporting. See the two "Session pre/post-tests" sections
  above for the design decisions. It is a distinct feature from tutor
  certification (`AssessmentAttempt` / `TopicCertification`, scoped to
  `TutorProfile`) — don't conflate the two when asked about "the assessment
  module."

`docs/thesis/feature-checklist.md` now marks all six modules complete.
