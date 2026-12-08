# DFD — Module 3: Match Tutors & Requests

Module 3.0 connects learners with tutors in three ways. A learner can rank open classes against a set of criteria (`POST /api/learner/match`). A learner can browse certified tutors, and anyone signed in can use the top-bar search (`GET /api/learner/tutors`, `GET /api/search`). When no class fits, a learner posts a topic request (public, or directed at one tutor). An eligible, certified tutor accepts the request by creating a new class for it. Administrators moderate the request queue and can recommend a specific class to a specific learner. Routes: `learner/match`, `learner/tutors`, `search`, `learner/topic-requests*`, `tutor/topic-requests*`, `admin/topic-requests*`, `admin/classes/[classId]/recommendations`.

Notation, externals and stores: [README.md](README.md). Parent process: 3.0 on [01-level1-system.md](01-level1-system.md).

## Level 2 — 3.0 Match Tutors & Requests

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P3_1("3.1<br/>Rank Class Matches"):::proc
    P3_2("3.2<br/>Browse & Search<br/>Tutors and Classes"):::proc
    P3_3("3.3<br/>Submit & Edit<br/>Topic Requests"):::proc
    P3_4("3.4<br/>Accept Request<br/>into Class"):::proc
    P3_5("3.5<br/>Moderate Topic Requests"):::proc
    P3_6("3.6<br/>Recommend Class<br/>to Learner"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D12[("D12 Topic Requests")]:::store
    D13[("D13 Class Recommendations")]:::store
    D16[("D16 Topic Certifications")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    %% 3.1 Rank Class Matches
    E2 -->|"match criteria"| P3_1
    P3_1 -->|"ranked matches, reasons"| E2
    D22 -->|"matching switch,<br/>name visibility"| P3_1
    D5 -->|"subjects and topics"| P3_1
    D1 -->|"learner grade,<br/>tutor IDs and status"| P3_1
    D6 -->|"classes and topics"| P3_1
    P3_1 -->|"expired suspensions lifted"| D6
    D7 -->|"session times"| P3_1
    D8 -->|"own enrollments,<br/>seat counts"| P3_1
    D16 -->|"tutor certifications"| P3_1

    %% 3.2 Browse & Search
    E2 -->|"tutor filters, search terms"| P3_2
    P3_2 -->|"tutor list, search results"| E2
    E3 -->|"search terms"| P3_2
    P3_2 -->|"own classes, request hits"| E3
    E4 -->|"search terms"| P3_2
    P3_2 -->|"classes, accounts"| E4
    D24 -->|"limit windows"| P3_2
    P3_2 -->|"hit counts"| D24
    D22 -->|"name visibility"| P3_2
    D5 -->|"subjects and topics"| P3_2
    D1 -->|"tutor and user records"| P3_2
    D16 -->|"certified topics"| P3_2
    D6 -->|"classes and topics"| P3_2
    P3_2 -->|"expired suspensions lifted"| D6
    D7 -->|"session times"| P3_2
    D8 -->|"own enrollments"| P3_2
    D12 -->|"open request pool"| P3_2

    %% 3.3 Submit & Edit Topic Requests
    E2 -->|"new, edited, renewed,<br/>cancelled request"| P3_3
    P3_3 -->|"my requests, status"| E2
    D22 -->|"matching switch"| P3_3
    D5 -->|"subjects and topics"| P3_3
    D1 -->|"directed tutor,<br/>tutor anonymous IDs"| P3_3
    D12 -->|"own requests, open count"| P3_3
    P3_3 -->|"new and edited requests,<br/>history"| D12
    D6 -->|"fulfilled class"| P3_3
    D7 -->|"next session"| P3_3
    P3_3 -->|"directed-request notice"| D3

    %% 3.4 Accept Request into Class
    E3 -->|"pool tab, class draft"| P3_4
    P3_4 -->|"open and accepted requests,<br/>new class ID"| E3
    D22 -->|"matching switch,<br/>picture rule"| P3_4
    D1 -->|"tutor profile, learner IDs,<br/>class counter"| P3_4
    P3_4 -->|"class code counter"| D1
    D16 -->|"tutor certifications"| P3_4
    D5 -->|"subjects and topics"| P3_4
    D12 -->|"request pool, request"| P3_4
    P3_4 -->|"accepted request, history"| D12
    D6 -->|"linked classes"| P3_4
    P3_4 -->|"class created from request"| D6
    D7 -->|"tutor sessions"| P3_4
    P3_4 -->|"new class sessions"| D7
    D8 -->|"enrolled counts"| P3_4
    P3_4 -->|"request accepted notice"| D3

    %% 3.5 Moderate Topic Requests
    E4 -->|"queue filters,<br/>close or re-open"| P3_5
    P3_5 -->|"request queue, new status"| E4
    D12 -->|"topic requests"| P3_5
    P3_5 -->|"status change, history"| D12
    D1 -->|"learner and tutor records"| P3_5
    D6 -->|"fulfilled class"| P3_5
    D7 -->|"next session"| P3_5
    P3_5 -->|"moderation entry"| D21
    P3_5 -->|"closed or re-opened notice"| D3

    %% 3.6 Recommend Class to Learner
    E4 -->|"learner, note"| P3_6
    P3_6 -->|"recommendations issued"| E4
    D6 -->|"class details"| P3_6
    D7 -->|"next session"| P3_6
    D1 -->|"learner, tutor ID"| P3_6
    D13 -->|"recommendations"| P3_6
    P3_6 -->|"new recommendation"| D13
    P3_6 -->|"recommendation notice"| D3
```

| Process | What it does | Routes (METHOD path) |
|---|---|---|
| 3.1 Rank Class Matches | Checks the learner's criteria (subject, topics, grade, preferred slots, class format) against the catalog. Gathers browsable classes the learner is not in and that don't clash with their timetable, then scores and ranks the top 20 | `POST /api/learner/match` |
| 3.2 Browse & Search Tutors and Classes | Lists tutors who hold at least one certified topic (learner only). Runs the role-aware top-bar search: learners get classes and tutors, tutors get their own classes and requests they could accept, admins get classes and accounts, and every role gets catalog topics | `GET /api/learner/tutors`, `GET /api/search` |
| 3.3 Submit & Edit Topic Requests | Learner lists, creates, edits, renews (after expiry) or cancels their own topic requests. Every change is written to the request history | `GET, POST /api/learner/topic-requests`, `PATCH /api/learner/topic-requests/[id]` |
| 3.4 Accept Request into Class | Tutor views the requests they are eligible for (directed to them, or public in a certified topic) and the ones they already accepted. Accepting creates a new published class with its sessions and links it to the request | `GET /api/tutor/topic-requests`, `POST /api/tutor/topic-requests/[id]/accept` |
| 3.5 Moderate Topic Requests | Admin lists and filters all requests; closes (CANCELLED) or re-opens (OPEN) one, with an audit entry and a learner notice | `GET /api/admin/topic-requests`, `PATCH /api/admin/topic-requests/[id]` |
| 3.6 Recommend Class to Learner | Admin lists the recommendations issued for a class and recommends the class to one learner, who is notified | `GET, POST /api/admin/classes/[classId]/recommendations` |

## Level 3 — 3.1 Rank Class Matches

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext

    P3_1_1("3.1.1<br/>Validate Match Criteria"):::proc
    P3_1_2("3.1.2<br/>Lift Expired Suspensions"):::proc
    P3_1_3("3.1.3<br/>Collect Candidate Classes"):::proc
    P3_1_4("3.1.4<br/>Score & Rank Classes"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D16[("D16 Topic Certifications")]:::store
    D22[("D22 Platform Settings")]:::store

    E2 -->|"match criteria"| P3_1_1
    P3_1_1 -->|"validation error"| E2
    D22 -->|"matching switch"| P3_1_1
    D5 -->|"subject and topics<br/>for grade"| P3_1_1
    P3_1_1 -->|"refresh trigger"| P3_1_2
    P3_1_2 -->|"suspensions lifted"| D6
    P3_1_1 -->|"valid criteria"| P3_1_3
    D1 -->|"learner grade,<br/>tutor IDs and status"| P3_1_3
    D22 -->|"name visibility"| P3_1_3
    D6 -->|"browsable classes, topics"| P3_1_3
    D7 -->|"sessions, own<br/>enrolled sessions"| P3_1_3
    D8 -->|"own enrollments,<br/>seat counts"| P3_1_3
    D16 -->|"tutor certified topics"| P3_1_3
    P3_1_3 -->|"candidate classes"| P3_1_4
    P3_1_1 -->|"criteria"| P3_1_4
    P3_1_4 -->|"top 20 matches, reasons"| E2
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 3.1.1 Validate Match Criteria | Learner-only, needs the `matchingEnabled` switch. Parses the body with `matchCriteriaSchema` and checks the subject and every topic exist for the chosen grade | `src/app/api/learner/match/route.ts:POST`, `src/lib/validations/match.ts`, `src/lib/subjects.ts:subjectExists/topicExists`, `src/lib/settings.ts:getSetting` |
| 3.1.2 Lift Expired Suspensions | Sets classes whose `suspendedUntil` has passed back to SCHEDULED so they show up in matching | `src/lib/moderation.ts:reinstateExpiredClasses` |
| 3.1.3 Collect Candidate Classes | Loads classes in the subject that are published and SCHEDULED, open for enrollment (no session started yet), grade-eligible, and taught by an ACTIVE tutor. Builds an anonymized DTO and drops classes the learner is already in or whose sessions clash with their timetable | `src/lib/classQueries.ts:browsableOrEnrolledWhere/learnerClassInclude/toLearnerClassDTO`, `src/lib/classSessions.ts:learnerEnrolledSessions/firstSessionClash` |
| 3.1.4 Score & Rank Classes | Hard filters: subject, browsable, seats left, solo/group format, an upcoming session, at least one matching topic. Score: 10 per matched topic, +5 per matched topic the tutor is certified in, up to 6 for schedule fit (share of sessions inside a preferred slot), a grade bonus (exact 6, adjacent 3, open-grade 2) and up to 2 for how soon the next session is. Sorted by score, ties go to the sooner next session | `src/lib/matching.ts:rankMatches/scoreClass/gradeMatchFor` |

## Level 3 — 3.2 Browse & Search Tutors and Classes

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P3_2_1("3.2.1<br/>Throttle Search Query"):::proc
    P3_2_2("3.2.2<br/>Browse Certified Tutors"):::proc
    P3_2_3("3.2.3<br/>Match Catalog Topics"):::proc
    P3_2_4("3.2.4<br/>Search Learner Scope"):::proc
    P3_2_5("3.2.5<br/>Search Tutor Scope"):::proc
    P3_2_6("3.2.6<br/>Search Admin Scope"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D12[("D12 Topic Requests")]:::store
    D16[("D16 Topic Certifications")]:::store
    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    %% Tutor browse (learner)
    E2 -->|"tutor filters, page"| P3_2_2
    P3_2_2 -->|"anonymized tutor list"| E2
    D22 -->|"name visibility"| P3_2_2
    D5 -->|"grade-eligible topics"| P3_2_2
    D1 -->|"active tutors"| P3_2_2
    D16 -->|"certified topics"| P3_2_2
    D6 -->|"published classes"| P3_2_2
    P3_2_2 -->|"suspensions lifted"| D6
    D7 -->|"next session"| P3_2_2

    %% Top-bar search
    E2 -->|"search terms, scope"| P3_2_1
    E3 -->|"search terms, scope"| P3_2_1
    E4 -->|"search terms, scope"| P3_2_1
    D24 -->|"limit window"| P3_2_1
    P3_2_1 -->|"hit count"| D24
    P3_2_1 -->|"accepted query, role"| P3_2_3
    D5 -->|"subjects and topics"| P3_2_3
    P3_2_3 -->|"topic hits,<br/>subject slugs"| P3_2_4
    P3_2_3 -->|"topic hits,<br/>subject slugs"| P3_2_5
    P3_2_3 -->|"topic hits,<br/>subject slugs"| P3_2_6

    D22 -->|"name visibility"| P3_2_4
    D1 -->|"certified tutors"| P3_2_4
    D16 -->|"certification status"| P3_2_4
    D6 -->|"browsable classes"| P3_2_4
    D7 -->|"session times"| P3_2_4
    D8 -->|"own enrollments"| P3_2_4
    P3_2_4 -->|"classes, tutors, topics"| E2

    D1 -->|"own tutor profile"| P3_2_5
    D16 -->|"own certified topics"| P3_2_5
    D6 -->|"own classes"| P3_2_5
    D12 -->|"open request pool"| P3_2_5
    P3_2_5 -->|"own classes, requests,<br/>topics"| E3

    D1 -->|"accounts"| P3_2_6
    D6 -->|"all classes"| P3_2_6
    P3_2_6 -->|"classes, accounts, topics"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 3.2.1 Throttle Search Query | Applies the per-user `SEARCH` rate-limit bucket (429 when exceeded). Ignores queries under 2 characters, rejects queries over 100, caps results per group at 6 (dropdown) or 30 (results page), and normalizes the scope | `src/app/api/search/route.ts:handleGet`, `src/lib/rateLimit.ts:bucket/limitOr429`, `src/lib/searchScopes.ts` |
| 3.2.2 Browse Certified Tutors | Lifts expired suspensions, then pages through ACTIVE tutors with at least one CERTIFIED topic. Optional filters: subjects (AND), grade, and a code or name query. Returns certified topics, "verified" classes and the next session date | `src/app/api/learner/tutors/route.ts:handleGet`, `src/lib/tutorSearch.ts:tutorSearchClauses`, `src/lib/moderation.ts:reinstateExpiredClasses` |
| 3.2.3 Match Catalog Topics | Finds catalog topic names that contain the query (for every role) and resolves subject names to slugs for the class search | `src/app/api/search/route.ts`, `src/lib/subjects.ts:getSubjects/resolveSubjectSlugs` |
| 3.2.4 Search Learner Scope | Finds browse-eligible classes the learner isn't in (by code, subject or topic) and certified ACTIVE tutors (by TUT code; also by name when names are switched on) | `src/app/api/search/route.ts` (learner branch), `src/lib/classQueries.ts:browseClassesWhere` |
| 3.2.5 Search Tutor Scope | Finds the tutor's own classes and the OPEN requests in their pool, by subject or topic | `src/app/api/search/route.ts` (tutor branch), `src/lib/topicRequestVisibility.ts:tutorPoolWhere` |
| 3.2.6 Search Admin Scope | Finds any class, and learner or tutor accounts by anonymous ID, name or email | `src/app/api/search/route.ts` (admin branch) |

## Level 3 — 3.3 Submit & Edit Topic Requests

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext

    P3_3_1("3.3.1<br/>List Own Requests"):::proc
    P3_3_2("3.3.2<br/>Validate Request Input"):::proc
    P3_3_3("3.3.3<br/>Create Topic Request"):::proc
    P3_3_4("3.3.4<br/>Edit, Renew or<br/>Cancel Request"):::proc
    P3_3_5("3.3.5<br/>Record Request History"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D12[("D12 Topic Requests")]:::store
    D22[("D22 Platform Settings")]:::store

    E2 -->|"list request"| P3_3_1
    D12 -->|"own requests,<br/>topics, slots"| P3_3_1
    D1 -->|"tutor anonymous IDs"| P3_3_1
    D6 -->|"fulfilled class"| P3_3_1
    D7 -->|"next session"| P3_3_1
    P3_3_1 -->|"my requests"| E2

    E2 -->|"new or changed request"| P3_3_2
    P3_3_2 -->|"validation error"| E2
    D22 -->|"matching switch"| P3_3_2
    D5 -->|"subject and topics<br/>for grade"| P3_3_2
    D1 -->|"directed tutor grade"| P3_3_2
    D12 -->|"owner, status,<br/>open count"| P3_3_2
    P3_3_2 -->|"valid new request"| P3_3_3
    P3_3_2 -->|"valid edit, renew,<br/>or cancel"| P3_3_4

    D1 -->|"directed tutor user"| P3_3_3
    P3_3_3 -->|"request, topics, slots"| D12
    P3_3_3 -->|"directed-request notice"| D3
    P3_3_3 -->|"created request"| E2
    P3_3_3 -->|"request ID"| P3_3_5

    D12 -->|"locked request row"| P3_3_4
    P3_3_4 -->|"new criteria, deadline,<br/>or CANCELLED"| D12
    P3_3_4 -->|"updated status"| E2
    P3_3_4 -->|"before snapshot"| P3_3_5

    D12 -->|"after snapshot"| P3_3_5
    P3_3_5 -->|"history entry"| D12
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 3.3.1 List Own Requests | Returns the learner's requests with topics, slots, the directed tutor and the tutor of the fulfilled class (anonymous IDs only), plus the class's next session | `src/app/api/learner/topic-requests/route.ts:GET` |
| 3.3.2 Validate Request Input | Learner-only. Validates with `createTopicRequestSchema`, `cancelTopicRequestSchema` or the RENEW schema. Checks subject and topics for the request's grade. A new request needs `matchingEnabled` and a directed tutor who exists and is grade-eligible. It also enforces at most 10 active OPEN requests (409) and checks ownership (404) and status | `src/app/api/learner/topic-requests/route.ts:POST`, `src/app/api/learner/topic-requests/[id]/route.ts:PATCH`, `src/lib/gradeLevels.ts:isStudentEligibleForTutor` |
| 3.3.3 Create Topic Request | In one transaction: creates the request with deduplicated topics and preferred slots and a 72-hour deadline. Notifies the directed tutor, if any | `src/app/api/learner/topic-requests/route.ts:POST`, `src/lib/topicRequestHistory.ts:requestDeadline`, `src/lib/notifications.ts:notify` |
| 3.3.4 Edit, Renew or Cancel Request | Locks the row (`SELECT … FOR UPDATE`). Cancel works from OPEN or ACCEPTED and unlinks the class. Edit is OPEN only and replaces topics and slots. Renew applies only to an expired OPEN request and resets the 72-hour deadline. Updates guard on `updatedAt` (409 on a stale write) | `src/app/api/learner/topic-requests/[id]/route.ts:PATCH`, `src/lib/topicRequestHistory.ts:lockTopicRequestRow` |
| 3.3.5 Record Request History | Writes a `TopicRequestHistory` row with before/after snapshots and an event type (CREATED, STATUS_CHANGED, RESUBMITTED, SLOTS_CHANGED, NOTE_CHANGED, DETAILS_CHANGED). An edit with no real change writes nothing | `src/lib/topicRequestHistory.ts:requestSnapshot/recordRequestHistory` |

## Level 3 — 3.4 Accept Request into Class

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext

    P3_4_1("3.4.1<br/>List Request Pool"):::proc
    P3_4_2("3.4.2<br/>Check Eligibility<br/>and Class Draft"):::proc
    P3_4_3("3.4.3<br/>Issue Class Code"):::proc
    P3_4_4("3.4.4<br/>Create Class and<br/>Claim Request"):::proc
    P3_4_5("3.4.5<br/>Record History and<br/>Notify Learner"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D12[("D12 Topic Requests")]:::store
    D16[("D16 Topic Certifications")]:::store
    D22[("D22 Platform Settings")]:::store

    E3 -->|"tab, subject, page"| P3_4_1
    D22 -->|"matching switch"| P3_4_1
    D1 -->|"tutor profile,<br/>learner anonymous IDs"| P3_4_1
    D16 -->|"certified topics"| P3_4_1
    D12 -->|"open or accepted requests"| P3_4_1
    D6 -->|"linked class"| P3_4_1
    D7 -->|"next session"| P3_4_1
    D8 -->|"enrolled count"| P3_4_1
    P3_4_1 -->|"request pool"| E3

    E3 -->|"class draft for request"| P3_4_2
    P3_4_2 -->|"validation error"| E3
    D22 -->|"matching switch"| P3_4_2
    D1 -->|"tutor grade"| P3_4_2
    D12 -->|"request, pool eligibility"| P3_4_2
    D16 -->|"certified topics"| P3_4_2
    D5 -->|"subject and topics"| P3_4_2
    P3_4_2 -->|"code request"| P3_4_3
    D1 -->|"class counter"| P3_4_3
    P3_4_3 -->|"incremented counter"| D1
    P3_4_3 -->|"class code"| P3_4_4
    P3_4_2 -->|"validated draft"| P3_4_4

    D1 -->|"locked tutor, picture,<br/>live grade"| P3_4_4
    D22 -->|"picture rule"| P3_4_4
    D6 -->|"tutor class status"| P3_4_4
    D7 -->|"tutor sessions"| P3_4_4
    D16 -->|"live certifications"| P3_4_4
    D12 -->|"locked request"| P3_4_4
    P3_4_4 -->|"ACCEPTED, linked class"| D12
    P3_4_4 -->|"class and topics"| D6
    P3_4_4 -->|"class sessions"| D7
    P3_4_4 -->|"request ID, before snapshot"| P3_4_5

    D12 -->|"after snapshot"| P3_4_5
    P3_4_5 -->|"history entry"| D12
    P3_4_5 -->|"request accepted notice"| D3
    P3_4_5 -->|"request status, class ID"| E3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 3.4.1 List Request Pool | Tutor-only, needs `matchingEnabled`. The `open`, `public` and `directed` tabs list OPEN, unexpired requests directed to the tutor or public in a subject and topic they are CERTIFIED for; directed requests come first. The `accepted` tab lists ACCEPTED and ENROLLED requests linked to the tutor's classes, with seat counts. Learners appear as anonymous ID, picture, grade and section | `src/app/api/tutor/topic-requests/route.ts:GET`, `src/lib/topicRequestVisibility.ts:tutorPoolWhere` |
| 3.4.2 Check Eligibility and Class Draft | Request must be OPEN and unexpired, grade-eligible, and in the tutor's pool. The class subject must equal the request's. Topics are normalized, must cover every requested topic, must be active in the catalog and must all be certified. Every session's topic must be a class topic. No session may be in the past and none may overlap another in the draft | `src/app/api/tutor/topic-requests/[id]/accept/route.ts:POST`, `src/lib/requestTopicCoverage.ts:missingRequestedTopics`, `src/lib/classSessions.ts:hasInternalOverlap`, `src/lib/gradeLevels.ts` |
| 3.4.3 Issue Class Code | Upserts the `CLASS` row of `IdCounter` atomically and formats `C-XXXX` | `src/lib/idGenerator.ts:generateClassCode` |
| 3.4.4 Create Class and Claim Request | One ReadCommitted transaction (15 s timeout). Locks the tutor profile and the request row and checks for overlap with the tutor's other sessions. Re-checks the profile-picture rule, the live certifications, the grade and the requested topics. Claims the request with a conditional `updateMany` (409 if another tutor won). Then creates the published SCHEDULED class with its topics and sessions and links it to the request. The learner is not enrolled | `src/app/api/tutor/topic-requests/[id]/accept/route.ts:POST`, `src/lib/classLocks.ts:lockTutorSchedule`, `src/lib/classSessions.ts:hasSessionOverlap`, `src/lib/profilePicturePolicy.ts:profilePictureActionError` |
| 3.4.5 Record History and Notify Learner | Writes the STATUS_CHANGED history row and a `TOPIC_REQUEST_ACCEPTED` notification that links to the new class | `src/lib/topicRequestHistory.ts:recordRequestHistory`, `src/lib/notifications.ts:notify` |

## Level 3 — 3.5 Moderate Topic Requests

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P3_5_1("3.5.1<br/>List Request Queue"):::proc
    P3_5_2("3.5.2<br/>Validate Status Change"):::proc
    P3_5_3("3.5.3<br/>Apply Status Change"):::proc
    P3_5_4("3.5.4<br/>Log and Notify Learner"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D12[("D12 Topic Requests")]:::store
    D21[("D21 Audit Log")]:::store

    E4 -->|"filters, sort, page"| P3_5_1
    D12 -->|"requests, topics"| P3_5_1
    D1 -->|"learner names, IDs,<br/>directed tutor ID"| P3_5_1
    D6 -->|"fulfilled class"| P3_5_1
    D7 -->|"next session"| P3_5_1
    P3_5_1 -->|"request queue"| E4

    E4 -->|"close or re-open, reason"| P3_5_2
    D12 -->|"current status"| P3_5_2
    P3_5_2 -->|"validation error"| E4
    P3_5_2 -->|"valid change"| P3_5_3
    D12 -->|"before and after snapshot"| P3_5_3
    P3_5_3 -->|"new status, deadline,<br/>history entry"| D12
    P3_5_3 -->|"changed request"| P3_5_4
    P3_5_4 -->|"status change entry"| D21
    P3_5_4 -->|"closed or re-opened notice"| D3
    P3_5_4 -->|"new status"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 3.5.1 List Request Queue | Admin-only. Filters by status (OPEN = unexpired, EXPIRED = OPEN past its deadline, or any other status), subject, and public or directed. Searches learner name, anonymous ID or topic, with sorting and paging | `src/app/api/admin/topic-requests/route.ts:GET`, `src/lib/sortParams.ts:parseSort` |
| 3.5.2 Validate Status Change | Validates with `moderateTopicRequestSchema`. A CANCELLED or FULFILLED request can't be cancelled, and only a CANCELLED or ACCEPTED request can be re-opened | `src/app/api/admin/topic-requests/[id]/route.ts:PATCH`, `src/lib/validations/admin.ts` |
| 3.5.3 Apply Status Change | Sets the new status and unlinks the class. Re-opening also resets the 72-hour deadline. Writes a history row | `src/lib/topicRequestHistory.ts:requestSnapshot/recordRequestHistory/requestDeadline` |
| 3.5.4 Log and Notify Learner | Writes the `TOPIC_REQUEST_STATUS_CHANGE` audit entry with the reason, and a `TOPIC_REQUEST_REOPENED` notification. A close includes the reason in the message | `src/app/api/admin/topic-requests/[id]/route.ts:PATCH`, `src/lib/auditLog.ts`, `src/lib/notifications.ts:notify` |

## Level 3 — 3.6 Recommend Class to Learner

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P3_6_1("3.6.1<br/>List Class Recommendations"):::proc
    P3_6_2("3.6.2<br/>Validate Recommendation"):::proc
    P3_6_3("3.6.3<br/>Save Recommendation"):::proc
    P3_6_4("3.6.4<br/>Notify Learner"):::proc

    D1[("D1 Users")]:::store
    D3[("D3 Notifications")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D13[("D13 Class Recommendations")]:::store

    E4 -->|"class ID"| P3_6_1
    D13 -->|"class recommendations"| P3_6_1
    D1 -->|"learner ID, grade, section"| P3_6_1
    P3_6_1 -->|"recommendations issued"| E4

    E4 -->|"learner, note"| P3_6_2
    D6 -->|"class, topics"| P3_6_2
    D7 -->|"next session"| P3_6_2
    D1 -->|"learner role,<br/>tutor anonymous ID"| P3_6_2
    D13 -->|"existing recommendation"| P3_6_2
    P3_6_2 -->|"validation error"| E4
    P3_6_2 -->|"valid recommendation,<br/>class details"| P3_6_3
    P3_6_3 -->|"new recommendation"| D13
    P3_6_3 -->|"created recommendation"| E4
    P3_6_3 -->|"learner, class details"| P3_6_4
    P3_6_4 -->|"recommendation notice"| D3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 3.6.1 List Class Recommendations | Admin-only. Lists the recommendations for a class, newest first, with note, dismissal date and the learner's anonymous ID, grade and section | `src/app/api/admin/classes/[classId]/recommendations/route.ts:GET` |
| 3.6.2 Validate Recommendation | Class must exist (404). Body validated with `createClassRecommendationSchema`. The target must be a STUDENT_LEARNER (404), and a recommendation for the same class and learner returns 409 | `src/app/api/admin/classes/[classId]/recommendations/route.ts:POST`, `src/lib/validations/classRecommendation.ts` |
| 3.6.3 Save Recommendation | Creates the `ClassRecommendation` (class, learner, admin, optional note) inside a transaction | same route, `POST` |
| 3.6.4 Notify Learner | Builds the `CLASS_RECOMMENDED_BY_ADMIN` message: subject, code, grade, the tutor's anonymous ID, up to 3 topics and the next session. The admin's note is left out | `src/lib/classRecommendation.ts:classRecommendationMessage`, `src/lib/notifications.ts:notify` |

## Notes

- **Matching switch.** The `matchingEnabled` setting (D22) gates `POST learner/match`, `POST learner/topic-requests`, `GET tutor/topic-requests` and `POST tutor/topic-requests/[id]/accept` (403 when off). It does not gate a learner's GET or PATCH of their own requests, tutor browse, search, or the admin routes.
- **Privacy (RA 10173).** Learner-facing results expose a tutor's `id` and `anonymousId`, plus picture, grade and section. Real names appear only when `showTutorRealNames` is on (`toLearnerClassDTO`, `learner/tutors`, search learner branch). Name search follows the same switch (`tutorSearchClauses`). Tutors see learners only as anonymous ID, picture, grade and section (`tutor/topic-requests`). Request listings and the recommendation notice carry only the tutor's anonymous ID. Only admin routes (3.2.6, 3.5.1) return real names and emails.
- **Request lifecycle.** A request is OPEN for 72 hours (`requestDeadline`). After that it reads as expired (still status OPEN) until the learner renews it. OPEN → ACCEPTED happens in 3.4. ACCEPTED → ENROLLED, FULFILLED, or back to OPEN is driven by Module 2 (enroll/unenroll, class completion or cancellation) through `src/lib/updateTopicRequest.ts`. That is the "requests fulfilled or reopened" flow from 2.0 to D12 on Level 1, so it is not drawn here.
- **Concurrency.** Learner edits and the tutor accept lock the `topic_requests` row (`FOR UPDATE`) and write conditionally on `updatedAt`, so a stale write gets 409. Accept also locks the tutor profile, so its session-overlap check is serialized with other scheduling writes. The claim is a conditional `updateMany` on the pool filter, which means two tutors can't both win the same request.
- **Class code outside the transaction.** `generateClassCode` increments `IdCounter` before the accept transaction starts. If the transaction fails, that code number is skipped and never used.
- **Side-effect writes on read routes.** `POST learner/match` and `GET learner/tutors` first call `reinstateExpiredClasses()`, a write to D6 that lifts expired suspensions.
- **Load control.** `GET /api/search` is the only route here with a D24 rate limit (per-user `SEARCH` bucket). `search` and `learner/tutors` also run in the in-memory `withQueue("read")` lane (load shedding, 503). That queue is not a data store.
- **Not in this module.** `src/lib/browseRanking.ts` (criteria-free default order for the class browse list) is used only by `GET /api/classes` (Module 2). It shares `GRADE_WEIGHTS` and `gradeMatchFor` with `matching.ts`.
