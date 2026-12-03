# Module 3 — Tutor Matching: DFD (Level 0 to Level 3)

Covers learner matching (scored ranking of classes), topic requests that fall back when nothing scores well, tutor acceptance of requests, and admin recommendations.

Sources: `src/app/api/{learner/match,learner/tutors,learner/topic-requests,tutor/topic-requests,admin/topic-requests,admin/classes/[classId]/recommendations}`, `src/lib/{matching,tutorSearch,requestQueue,requestAcceptance,topicRequestHistory,topicRequestVisibility,updateTopicRequest,classRecommendation,requestTopicCoverage}.ts`.

## Level 0 — Context

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]

    P0((0 Tutor matching))

    L -- "match criteria, topic request" --> P0
    P0 -- "ranked classes, request status" --> L
    T -- "accept request, view queue" --> P0
    P0 -- "open requests" --> T
    A -- "recommend class to learner, manage requests" --> P0
    P0 -- "recommendation, request history" --> A
```

## Level 1 — Processes and stores

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]

    P1(["3.1 Filter candidate classes"])
    P2(["3.2 Score and rank"])
    P3(["3.3 Manage topic requests"])
    P4(["3.4 Recommend classes"])

    D1[("tutor_classes, class_sessions, class_enrollments, tutor_profiles")]
    D2[("topic_requests, topic_request_topics, topic_request_slots, topic_request_history")]
    D3[("class_recommendations")]
    D4[("topic_certifications, subjects, topics")]

    L --> P1
    D1 --> P1
    D4 --> P1
    P1 --> P2 --> L
    L --> P3
    P3 <--> D2
    T --> P3
    P3 -- "accepted request creates or links class" --> D1
    A --> P4 --> D3
    P4 --> D1
    D3 -- "recommendation shown" --> L
```

## Level 2 — Detail of each process

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    L[Learner]
    T[Tutor]
    A[Admin]

    subgraph P1 [3.1 Filter]
      P11(["3.1.1 Require subject and grade"])
      P12(["3.1.2 Keep open, published, not full classes"])
      P13(["3.1.3 Drop classes with no upcoming session"])
    end
    subgraph P2 [3.2 Score]
      P21(["3.2.1 Grade score: exact 6, adjacent 3, any 2, none 0"])
      P22(["3.2.2 Topic overlap score"])
      P23(["3.2.3 Schedule fit score"])
      P24(["3.2.4 Sort by total, return top results"])
    end
    subgraph P3 [3.3 Topic requests]
      P31(["3.3.1 Create request with topics and slots"])
      P32(["3.3.2 Tutor accepts: check eligibility and coverage"])
      P33(["3.3.3 Update status and write history"])
    end

    DB1[("tutor_classes, class_sessions, class_enrollments")]
    DB2[("topic_requests, topic_request_topics, topic_request_slots")]
    DB3[("topic_request_history")]
    DB4[("topic_certifications")]

    L --> P11 --> P12 --> P13
    DB1 --> P12
    P13 --> P21 --> P24
    P22 --> P24
    P23 --> P24
    DB1 --> P23
    P24 --> L
    L --> P31 --> DB2
    T --> P32
    DB4 --> P32
    P32 --> P33 --> DB2
    P33 --> DB3
    A --> P33
```

## Level 3 — Request status lifecycle (3.3 in detail)

```mermaid
%%{init: {"flowchart": {"curve": "step"}}}%%
flowchart LR
    OPEN((OPEN))
    ACC((ACCEPTED))
    ENR((ENROLLED))
    FUL((FULFILLED))
    CAN((CANCELLED))
    DB[("topic_requests, topic_request_history")]

    OPEN -- "tutor accepts" --> ACC
    ACC -- "learner enrolls in linked class" --> ENR
    ENR -- "class completed" --> FUL
    OPEN -- "learner or admin cancels" --> CAN
    ACC -- "learner or admin cancels" --> CAN
    OPEN & ACC & ENR & FUL & CAN -.-> DB
```
