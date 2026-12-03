# Module 5 — Chatbot Assistant: DFD (Level 0 to Level 3)

A deterministic intent matcher. No LLM. Unmatched queries are logged for admin review.

Sources: `src/app/api/chatbot/route.ts`, `src/app/api/admin/chatbot-misses/route.ts`, `src/lib/chatbot/{classifier,normalize,intents,faq,recommend,respond,misses,types}.ts`.

## Level 0 — Context

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    V[Public visitor]
    L[Learner]
    T[Tutor]
    A[Admin]

    P0((0 Chatbot))

    V -- "question" --> P0
    L -- "question" --> P0
    T -- "question" --> P0
    P0 -- "answer, navigation, session suggestions" --> V
    P0 -- "answer, navigation, session suggestions" --> L
    P0 -- "answer, navigation, session suggestions" --> T
    A -- "review misses" --> P0
    P0 -- "unmatched query list" --> A
```

## Level 1 — Processes and stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    U[Visitor, learner or tutor]
    A[Admin]

    P1(["5.1 Normalize text"])
    P2(["5.2 Classify intent"])
    P3(["5.3 Answer from intents or FAQ"])
    P4(["5.4 Recommend classes"])
    P5(["5.5 Log unmatched query"])
    P6(["5.6 Review misses"])

    D1[("tutor_classes, class_sessions, class_enrollments")]
    D2[("chatbot_misses")]

    U --> P1 --> P2 --> P3 --> U
    P2 -- "low confidence" --> P5 --> D2
    P2 -- "recommend intent" --> P4
    D1 --> P4 --> U
    A --> P6 <--> D2
```

## Level 2 — Classifier pipeline

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    Q[User query]
    P21(["5.2a Tokenize and typo-tolerant normalize"])
    P22(["5.2b Score intents by keyword, synonym and regex"])
    P23(["5.2c Role-aware filter"])
    GATE{"Confidence gate"}
    P24(["5.3 Return intent answer"])
    P25(["5.5 Log miss"])
    D2[("chatbot_misses")]

    Q --> P21 --> P22 --> P23 --> GATE
    GATE -- "above threshold" --> P24
    GATE -- "below threshold" --> P25 --> D2
```

## Level 3 — Miss logging and review

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    V[Visitor or signed-in user]
    A[Admin]
    D2[("chatbot_misses")]

    S1(["5.5.1 Store message, role, optional userId, timestamp"])
    S2(["5.6.1 List misses, newest first"])
    S3(["5.6.2 Admin reviews and acts on the query"])

    V --> S1 --> D2
    A --> S2 --> D2
    S2 --> S3
```
