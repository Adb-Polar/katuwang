# Plan: Improve Auto Match and the Chatbot

## Context

A review of both features (branch `feat/defense-demo-seed`) found they work but have gaps that show up in a live demo:

- **Chatbot:** in a probe of 31 typical learner/tutor questions, ~9 got a confident *wrong* answer. Cause: FAQ entries list generic words ("how", "what", "who", "class", "now", "work", "start") as keywords; one FAQ keyword hit (weight 2) clears `MIN_SCORE = 2`, so any "how do I…" question can land on an unrelated FAQ. Some common questions have no intent at all, and the class-recommendation subject map in `recommend.ts` predates the current 47-subject catalog (half its keys are gone; 36 senior-high subjects have no keywords), plus substring matching ("ict" inside "predict").
- **Auto Match:** suspended/banned tutors' classes are still matched (and browsable); schedule fit is uncapped (3 pts per fitting session can outrank topic relevance); classes that clash with the learner's existing schedule are recommended even though enrollment will reject them; the empty-state "Ask for one" link drops the searched subject/topics.

Goal: every probe question either routes correctly or falls through to the logged fallback, recommendations use the live catalog, and Auto Match only shows classes the learner can actually join, ranked by topic relevance first.

## Step 0 — Housekeeping (project rules)
- Copy this plan to `docs/plans/auto-match-and-chatbot-improvements.md`.
- Log each part in `Changes.md` (new Parts), add `[ ]` lines to `docs/backlog/TOTEST.txt`, and record the tutor-status visibility rule in `docs/reference/decisions.md` (+ `feature-checklist.md` if status changes).
- No schema change, no DB writes. Commit only when told.

## Part A — Chatbot

### A1. Stop generic words from triggering FAQs (biggest win)
Files: `src/lib/chatbot/faq.ts`, `src/lib/chatbot/classifier.ts`
- Remove question/filler words from FAQ `keywords` (`how`, `what`, `who`, `why`, `now`, `work`, `start`, and lone `class` where it isn't the distinguishing word). Keep only words that identify the entry.
- In `classify()`, require an FAQ to hit **at least 2 distinct keywords** (or 1 keyword + a pattern, if FAQ patterns are added) before it can win. Intents keep the current rule (their patterns already carry the specificity).
- Add a shared `QUESTION_WORDS` set; a test asserts no FAQ/intent `keywords` array contains one.

### A2. Fill the missing intents / widen narrow ones
File: `src/lib/chatbot/intents.ts` (follow the existing `Intent` shape: `id`, `category: "nav"`, `roles`, `keywords`, `patterns`, `response`, `link`, `suggestions`; links via existing paths / `portalPath`).
- **Widen** `nav_leave_class`: also match bare `unenroll|drop|leave` without "class".
- **New learner intents:** `nav_session_tests` (what is a pre/post test, how to take one) → class page / My Classes; `nav_test_results` ("my scores/results/progress") → `/learner/progress`; `nav_certificates` → `/learner/certificates`; `nav_next_session` ("when/what time is my next class") → `/learner` overview; `nav_report` (report a tutor/class) → explains the Report button on the class/tutor page + `/learner/reports`.
- **New tutor intents:** `nav_session_test_builder` (create pre/post test for a session); `nav_grade_rule` ("can I teach grade X") answering the existing rule (tutors teach classes at or below their own grade — `isTargetGradeEligibleForTutor` in `src/lib/gradeLevels.ts`).
- **Taglish:** add verbs to `SYNONYMS` in `src/lib/chatbot/normalize.ts` (e.g. `gumawa/gawa → create`, `sumali → join`, `iskedyul → schedule`, `resulta → result`) so "paano gumawa ng class" reaches `nav_create_class`.
- Add a small "about the app" smalltalk answer so "who made this app" doesn't fall to `faq_grades`.

### A3. Rebuild recommendation subject detection from the live catalog
File: `src/lib/chatbot/recommend.ts`
- Derive keywords from `getSubjects()` (`src/lib/subjects.ts`): each subject's name words (e.g. "Chemistry 3" → `chemistry`) and topic names. Keep `SUBJECT_KEYWORDS` only as a small alias map keyed by **current** slugs (math/maths, bio, chem, PE…); delete stale keys.
- Match on **word boundaries** (tokenize with `tokenize()` from `normalize.ts`, compare tokens/phrases) instead of `text.includes()`.
- When several subjects tie (e.g. `chemistry` → `SCIENCE`, `SSHS_CHEMISTRY_1`, `SSHS_CHEMISTRY_3`), prefer one available in the learner's grade (reuse the grade check behind `subjectExists(..., { gradeLevel })` in `subjects.ts`; export the helper if needed), then the most specific (topic hit > name hit > alias).
- Recommend path reuses `rankMatches`, so it inherits Part B fixes automatically.

## Part B — Auto Match

### B1. Hide classes of suspended/banned tutors
File: `src/lib/classQueries.ts`
- Add `tutorProfile: { user: { status: "ACTIVE" } }` to the browsable branch of `browsableOrEnrolledWhere()` (and to the other browse `where` in the same file). Already-enrolled learners still see their classes (the `enrollments.some` branch stays).
- Covers Auto Match, Browse Classes, and the chatbot recommender in one place. Log in `decisions.md`.

### B2. Cap schedule fit so topic relevance leads
File: `src/lib/matching.ts`
- Replace `scheduleFitCount * WEIGHTS.scheduleFit` with a bounded term: `WEIGHTS.scheduleFit * (fitting / upcoming.length)` with `scheduleFit` raised to ~6, so a perfect schedule fit is worth less than one extra matched topic (10).
- Keep `scheduleFitCount` in `reasons` (UI text "fits N of your times" unchanged).

### B3. Don't recommend classes that clash with the learner's schedule
File: `src/app/api/learner/match/route.ts` (and `recommend.ts`)
- Load the learner's enrolled SCHEDULED sessions once (same query as `findLearnerSessionConflict` in `src/lib/classSessions.ts`; extract a pure overlap helper there so it can run in memory over many classes without N queries).
- Drop clashing classes before `rankMatches` (or mark them `reasons.clash` and sort last — default: drop, since enrollment would reject them).
- Clean up `prisma.user?.findUnique?.(` → plain call (fix the test mock instead).

### B4. Carry criteria into the topic-request form
Files: `src/components/learner/MatchFinder.tsx`, `src/app/learner/tutors/page.tsx`, `src/components/learner/TopicRequestManager.tsx`
- Empty-state link → `/learner/tutors?tab=requests&subject=…&topics=…`; the page passes them as initial values to the request form.

## Tests (Vitest, existing `__tests__` dirs)
- `src/lib/chatbot/__tests__/classifier.test.ts`: table test of the 31 probe questions (from the review) with expected intent/FAQ/fallback; "no generic keywords" test; FAQ needs ≥2 hits.
- `src/lib/chatbot/__tests__/recommend.test.ts`: "help in chemistry" for a Grade 12 learner → an SHS chemistry slug; "predict" doesn't select TLE.
- `src/lib/__tests__/matching.test.ts`: 2-topic/no-fit class outranks 1-topic/all-fit class; fit term bounded.
- `src/app/api/learner/match/__tests__`: suspended tutor's class excluded; clashing class excluded.
- `src/lib/__tests__` for `classQueries` where-clause includes tutor ACTIVE.

## Verification
1. `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test` — all green.
2. Re-run the 31-question probe: zero confident wrong answers (correct route or fallback).
3. In the app (`pnpm dev`, demo seed accounts from `prisma/seedDefenseDemo.ts`):
   - Learner Auto Match for SSHS_CHEMISTRY_3 / Acid-Base Titrations returns the scheduled demo class; suspend the demo tutor in Admin → class disappears from Auto Match and Browse; reinstate → returns.
   - Empty Auto Match → "Ask for one" opens the request form pre-filled.
   - Chatbot as learner: "help in chemistry", "how do i unenroll", "what is a pre-test", "where are my certificates"; as tutor: "paano gumawa ng class", "can i teach grade 12 if im grade 11".

## Order of work
A1 → A2 → A3 (chatbot, highest demo impact), then B1 → B2 → B3 → B4. Each part is independently shippable with its own Changes.md entry.
