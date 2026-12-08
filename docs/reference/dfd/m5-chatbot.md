# DFD — Module 5: Answer Chatbot Questions

Process 5.0 is the in-portal assistant. It is deterministic: no LLM and no outside NLP service. A message is tokenised, checked against a fixed intent catalogue (`src/lib/chatbot/intents.ts`) and FAQ list (`src/lib/chatbot/faq.ts`), and answered with a predefined reply. The one data-driven reply is the learner class recommendation, which ranks live classes. Messages that match nothing are logged so admins can grow the FAQ. Routes: `POST /api/chatbot` (any signed-in role; the widget is mounted only in the learner and tutor portals, so admins have no chat widget) and `GET /api/admin/chatbot-misses` (admin review of logged misses). Background: [`../chatbot.md`](../../explanation/chatbot.md).

## Level 2 — 5.0 Answer Chatbot Questions

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P5_1("5.1<br/>Check Access & Rate Limit"):::proc
    P5_2("5.2<br/>Classify Intent"):::proc
    P5_3("5.3<br/>Compose Reply"):::proc
    P5_4("5.4<br/>Log & Review Misses"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D16[("D16 Topic Certifications")]:::store
    D20[("D20 Chatbot Misses")]:::store
    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    E2 -->|"chatbot question"| P5_1
    E3 -->|"chatbot question"| P5_1
    P5_1 -->|"limit, disabled or<br/>validation error"| E2
    P5_1 -->|"limit, disabled or<br/>validation error"| E3
    D24 -->|"limit window"| P5_1
    P5_1 -->|"hit count"| D24
    D22 -->|"chatbot switch"| P5_1
    P5_1 -->|"validated message"| P5_2

    D1 -->|"grade level"| P5_2
    P5_2 -->|"message, context,<br/>best intent or FAQ"| P5_3

    D5 -->|"subjects and topics"| P5_3
    D6 -->|"browsable classes"| P5_3
    D7 -->|"class sessions,<br/>enrolled session times"| P5_3
    D8 -->|"enrollment counts"| P5_3
    D16 -->|"tutor certified topics"| P5_3
    D1 -->|"tutor status, anonymousId"| P5_3
    D22 -->|"real-name setting"| P5_3
    P5_3 -->|"FAQ, navigation or<br/>class-card reply"| E2
    P5_3 -->|"FAQ or navigation reply"| E3
    P5_3 -->|"unmatched message"| P5_4

    P5_4 -->|"miss row"| D20
    D20 -->|"recent misses"| P5_4
    E4 -->|"role, search, sort, page"| P5_4
    P5_4 -->|"grouped misses"| E4
```

| Process | What it does | Routes (METHOD path) |
|---|---|---|
| 5.1 Check Access & Rate Limit | Charges the per-user `CHATBOT` bucket (20 a minute), refuses with 403 when `chatbotEnabled` is off, and validates the message (1–500 characters). | `POST /api/chatbot` |
| 5.2 Classify Intent | Loads the caller's grade level into the chat context, then scores role-gated intents and FAQ entries and picks the best one or none. | `POST /api/chatbot` |
| 5.3 Compose Reply | Builds the reply: FAQ answer, navigation or small-talk text with deep links, or (learners only) up to 3 recommended class cards. If nothing matched, it returns role-specific suggestion chips and passes the message to 5.4. | `POST /api/chatbot` |
| 5.4 Log & Review Misses | Stores each unmatched message, then lets admins review them grouped by role and normalised wording. | `POST /api/chatbot`, `GET /api/admin/chatbot-misses` |

## Level 3 — 5.1 Check Access & Rate Limit

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext

    P5_1_1("5.1.1<br/>Check User Hit Count"):::proc
    P5_1_2("5.1.2<br/>Check Chatbot Switch"):::proc
    P5_1_3("5.1.3<br/>Validate Message"):::proc
    P5_2("5.2<br/>Classify Intent"):::proc

    D22[("D22 Platform Settings")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    E2 -->|"chatbot question"| P5_1_1
    E3 -->|"chatbot question"| P5_1_1
    D24 -->|"limit window"| P5_1_1
    P5_1_1 -->|"hit count"| D24
    P5_1_1 -->|"429 retry-after"| E2
    P5_1_1 -->|"429 retry-after"| E3
    P5_1_1 -->|"allowed request"| P5_1_2
    D22 -->|"chatbotEnabled"| P5_1_2
    P5_1_2 -->|"assistant unavailable"| E2
    P5_1_2 -->|"assistant unavailable"| E3
    P5_1_2 -->|"request body"| P5_1_3
    P5_1_3 -->|"field errors"| E2
    P5_1_3 -->|"field errors"| E3
    P5_1_3 -->|"validated message"| P5_2
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 5.1.1 Check User Hit Count | Counts the request in the `chatbot:user:<id>` window (20 per 60 s) and returns 429 with a retry-after when it is full. | `src/app/api/chatbot/route.ts:handlePost` → `src/lib/rateLimit.ts:bucket`, `limitOr429`; rule `CHATBOT` in `src/lib/rateLimitRules.ts` |
| 5.1.2 Check Chatbot Switch | Reads the `chatbotEnabled` setting (default on). Returns 403 "The assistant is currently unavailable." when it is off. | `src/lib/settings.ts:getSetting` |
| 5.1.3 Validate Message | Parses the JSON body with Zod (1–500 characters). Returns 400 with field errors when it fails. | `src/lib/validations/chatbot.ts:chatbotMessageSchema` |

## Level 3 — 5.2 Classify Intent

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    P5_1("5.1<br/>Check Access & Rate Limit"):::proc
    P5_2_1("5.2.1<br/>Build Chat Context"):::proc
    P5_2_2("5.2.2<br/>Normalise Message Tokens"):::proc
    P5_2_3("5.2.3<br/>Score Role Intents"):::proc
    P5_2_4("5.2.4<br/>Score FAQ Entries"):::proc
    P5_2_5("5.2.5<br/>Pick Best Match"):::proc
    P5_3("5.3<br/>Compose Reply"):::proc

    D1[("D1 Users")]:::store

    P5_1 -->|"validated message"| P5_2_1
    D1 -->|"grade level"| P5_2_1
    P5_2_1 -->|"message, role, grade"| P5_2_2
    P5_2_2 -->|"corrected tokens"| P5_2_3
    P5_2_2 -->|"corrected tokens"| P5_2_4
    P5_2_3 -->|"best intent, score"| P5_2_5
    P5_2_4 -->|"best FAQ, score"| P5_2_5
    P5_2_5 -->|"message, context,<br/>intent or FAQ or none"| P5_3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 5.2.1 Build Chat Context | Reads the caller's `gradeLevel`. Role and user id come from the session. | `src/app/api/chatbot/route.ts:handlePost` (`prisma.user.findUnique`) |
| 5.2.2 Normalise Message Tokens | Lowercases, strips accents and punctuation, drops stopwords, singularises, maps Taglish synonyms, and corrects one-edit typos against known keywords. | `src/lib/chatbot/normalize.ts:tokenize`, `src/lib/chatbot/classifier.ts:correctToken` |
| 5.2.3 Score Role Intents | Scores only the intents offered to the caller's role: keyword hit = 1, regex pattern hit = 3. | `src/lib/chatbot/classifier.ts:scoreIntent`, `intentAppliesTo` |
| 5.2.4 Score FAQ Entries | Scores role-allowed FAQ entries: keyword hit = 2. An entry needs 2 distinct hits or 1 keyword no other entry uses. | `src/lib/chatbot/classifier.ts:faqHits`, `faqAppliesTo` |
| 5.2.5 Pick Best Match | Keeps candidates with score ≥ 2 and score ÷ max(3, token count) ≥ 0.35. Intent ties break by category (recommend > nav > faq > smalltalk). An intent beats an FAQ unless the FAQ scores strictly higher. | `src/lib/chatbot/classifier.ts:classify` |

## Level 3 — 5.3 Compose Reply

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext

    P5_2("5.2<br/>Classify Intent"):::proc
    P5_3_1("5.3.1<br/>Return FAQ Answer"):::proc
    P5_3_2("5.3.2<br/>Extract Subject & Topics"):::proc
    P5_3_3("5.3.3<br/>Rank Open Classes"):::proc
    P5_3_4("5.3.4<br/>Build Navigation Reply"):::proc
    P5_3_5("5.3.5<br/>Serve Fallback Reply"):::proc
    P5_4("5.4<br/>Log & Review Misses"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D16[("D16 Topic Certifications")]:::store
    D22[("D22 Platform Settings")]:::store

    P5_2 -->|"FAQ match"| P5_3_1
    P5_2 -->|"recommend intent"| P5_3_2
    P5_2 -->|"nav or small-talk intent"| P5_3_4
    P5_2 -->|"no match"| P5_3_5

    P5_3_1 -->|"FAQ answer, link"| E2
    P5_3_1 -->|"FAQ answer, link"| E3

    D5 -->|"active subjects and topics"| P5_3_2
    P5_3_2 -->|"subject slug, topics"| P5_3_3
    D6 -->|"browsable classes, topics"| P5_3_3
    D7 -->|"class sessions,<br/>enrolled session times"| P5_3_3
    D8 -->|"enrollment counts"| P5_3_3
    D16 -->|"tutor certified topics"| P5_3_3
    D1 -->|"tutor status, anonymousId"| P5_3_3
    D22 -->|"real-name setting"| P5_3_3
    P5_3_3 -->|"class cards or<br/>request suggestion"| E2

    P5_3_4 -->|"text, deep links,<br/>suggestions"| E2
    P5_3_4 -->|"text, deep links,<br/>suggestions"| E3

    P5_3_5 -->|"unmatched message"| P5_4
    P5_3_5 -->|"suggestion chips"| E2
    P5_3_5 -->|"suggestion chips"| E3
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 5.3.1 Return FAQ Answer | Returns the FAQ entry's fixed answer and optional link. | `src/lib/chatbot/respond.ts:buildReply` (FAQ branch), `src/lib/chatbot/faq.ts:FAQ_ENTRIES` |
| 5.3.2 Extract Subject & Topics | Matches the message against active subject names, aliases, topic names and topic head words. When the learner's grade is known, subjects offered in that grade win. | `src/lib/chatbot/recommend.ts:extractCriteria` → `src/lib/subjects.ts:getSubjects`, `src/lib/catalogGrades.ts:availableInGrade` |
| 5.3.3 Rank Open Classes | Loads browsable classes for the subject (or ones the learner is already in), drops classes the learner is in or that clash with their enrolled sessions, then ranks them. With topics it uses the matching engine; without topics it orders open classes by soonest session. Returns up to 3 cards, or a "post a class request" link when none fit. | `src/lib/chatbot/recommend.ts:recommendClasses` → `src/lib/classQueries.ts:browsableOrEnrolledWhere`, `learnerClassInclude`, `toLearnerClassDTO`; `src/lib/classSessions.ts:learnerEnrolledSessions`, `firstSessionClash`; `src/lib/matching.ts:rankMatches` |
| 5.3.4 Build Navigation Reply | Resolves the intent's static or role-built response (for example, portal-specific paths) and attaches its deep link and follow-up suggestions. | `src/lib/chatbot/respond.ts:buildReply`, `resolveLink`; `src/lib/chatbot/intents.ts:INTENTS` |
| 5.3.5 Serve Fallback Reply | Hands the message to the miss log, then returns a generic reply with role-specific suggestion chips. | `src/lib/chatbot/respond.ts:buildReply` (fallback branch), `FALLBACK_SUGGESTIONS_BY_ROLE` |

## Level 3 — 5.4 Log & Review Misses

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P5_3("5.3<br/>Compose Reply"):::proc
    P5_4_1("5.4.1<br/>Record Miss"):::proc
    P5_4_2("5.4.2<br/>Load Recent Misses"):::proc
    P5_4_3("5.4.3<br/>Group & Page Misses"):::proc

    D20[("D20 Chatbot Misses")]:::store

    P5_3 -->|"unmatched message"| P5_4_1
    P5_4_1 -->|"message, role, user id"| D20
    E4 -->|"role, search, sort, page"| P5_4_2
    D20 -->|"latest 2000 misses"| P5_4_2
    P5_4_2 -->|"miss rows, filters"| P5_4_3
    P5_4_3 -->|"grouped misses"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 5.4.1 Record Miss | Inserts a `ChatbotMiss` row (message cut to 2000 characters, role, user id). An insert error is logged and swallowed, so the user still gets the fallback reply. | `src/lib/chatbot/respond.ts:logMiss` |
| 5.4.2 Load Recent Misses | Admin-only (ADMIN or SUPER_ADMIN). Reads the newest 2000 rows (message, role, createdAt) and parses the role, `q`, sort, direction and page parameters. | `src/app/api/admin/chatbot-misses/route.ts:GET` |
| 5.4.3 Group & Page Misses | Filters by role and substring, groups by role plus normalised token string, keeps the latest wording as a sample, counts each group with first and last seen, then sorts and pages (max 200 per page). | `src/lib/chatbot/misses.ts:aggregateMisses` |

## Notes

- **No LLM.** Every reply is predefined text from `intents.ts` or `faq.ts`, apart from the class cards in 5.3.3. The intent and FAQ catalogues are code constants, not data stores.
- **Order of checks in `POST /api/chatbot`:** session check (drawn in 1.2), then rate limit, then the `chatbotEnabled` switch, then Zod validation. A request made while the chatbot is switched off still uses up a rate-limit hit.
- **Role gating happens at classification time, not at the route.** The route takes any signed-in role, including ADMIN and SUPER_ADMIN, and `intents.ts` contains admin navigation intents. The admin portal does not mount `ChatWidget`, because `src/app/admin/layout.tsx` never passes `chatbotEnabled` to `PortalLayout`. An admin can therefore only reach the route by calling it directly, so that flow is not drawn.
- **Recommendation is learner-only** (the `recommend_class` intent has `roles: [LEARNER]`). It reads the same stores as class browsing and drops suspended or banned tutors' classes (`ACTIVE_TUTOR_WHERE`).
- **Privacy:** recommendation cards carry only the class code, subject, match reasons and a link (`recommend.ts`). No tutor identity reaches the chat. `toLearnerClassDTO` adds real names only when `showTutorRealNames` is on, and the card builder drops them anyway.
- **Dev-only field:** outside production the response also includes `debugScore` (the classifier score), for tuning the knowledge base.
- **Misses review is read-only.** No route edits or deletes `ChatbotMiss` rows. Grouping happens in JavaScript because the group key is a derived token string, not a stored column.
- **Level-1 differences:** the code also reads D8 Enrollments and D16 Topic Certifications (through `learnerClassInclude` and `learnerEnrolledSessions`), and E4 sends filter parameters into 5.4. Level 1 does not draw these flows. Level 2 above follows the code.
