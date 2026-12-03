# Katuwang — Data Flow Diagrams (Level 0 & Level 1)

Prepared for the Capstone 2 panel presentation (IT 124, Module 01 — System
Design Refinement). The diagrams show the **system as actually built**:
every process maps to a real portal area and API route group, and every data
store maps to one Prisma model or a small group of related models in
`prisma/schema.prisma` / `docs/reference/erd.md`. Last checked against the
code on 2026-12-03 (see `docs/reviews/erd-dfd-audit.md`).

The rendered images are in this folder: `dfd-level0.png/.svg` and
`dfd-level1.png/.svg`. Regenerate them with `mmdc -i dfd-levelN.mmd -o dfd-levelN.png` (both use the `elk` layout, so mermaid-cli 11+ is needed).

**Notation** (Yourdon / DeMarco, drawn as a Mermaid flowchart):

| Symbol | Meaning |
|---|---|
| rectangle | External entity: a role or an outside service (the system boundary) |
| circle `(( ))` | Process: a transformation the system performs |
| open-ended box `[( )]` | Data store: persisted data |
| labelled arrow | Data flow (what moves, not control) |

**Rules this DFD meets:**
- **Balanced:** every Level 0 flow is decomposed into Level 1 flows.
- **No write-only or read-only store:** every store has at least one inbound and one outbound flow.
- **No direct flows that skip a process:** nothing goes from an external entity to a store, from a store to another store, or from one external entity to another.
- **Notifications:** every process that writes to DS10 is drawn.

**Setting-gated behaviour.** Each of these is a `PlatformSetting` in DS12 that an admin can toggle:

| Setting | Default | Effect on the DFD |
|---|---|---|
| `registrationOpen` | on | 1.0 accepts new registrations. |
| `requireRegistrationApproval` | off | When on, **learner and tutor** accounts start `PENDING` until 2.0 approves them. |
| `requireEmailVerification` | off | When on, 1.0 blocks login until the emailed link is used. |
| `requireCertificationForClassCreation` | **off** | When on, 4.0 lets a tutor create a class only for topics the tutor holds a `CERTIFIED` row for in DS3. |
| `autoCertifyOnAssessmentPass` | off | When on, 3.0 certifies automatically when the quiz is passed, with no admin decision. |
| `matchingEnabled` | on | Gates the 5.0 auto-match and the 6.0 accept flow. |
| `showTutorRealNames` | **off** | When on, 5.0 shows tutor real names to learners. The RA 10173 double-blind rule depends on this staying off. |
| `sessionTestsEnabled` | on | Gates 7.0. |
| `chatbotEnabled` | on | Gates 10.0. |

**Anonymity (RA 10173).** While `showTutorRealNames` is off, every flow between
a learner and a tutor carries only the anonymous ID (`STU-####` / `TUT-####`),
never a real name, email or contact detail.

---

## Level 0 — Context Diagram

This diagram shows the whole platform as a single process: its boundary and the four
external entities it exchanges data with.

![Level 0 context diagram](dfd-level0.png)

```mermaid
%%{init: {"layout": "elk", "flowchart": {"curve": "basis", "nodeSpacing": 60, "rankSpacing": 120}} }%%
flowchart LR
    %% ===== Katuwang — Context Diagram (Level 0 DFD) =====
    %% One arrow per direction per entity; each line of a label is one data flow.

    L["Student<br/>Learner"]
    T["Student<br/>Tutor"]
    A["Administrator"]
    M["Email / SMTP<br/>Service"]

    P(("0<br/>Katuwang<br/>Peer Tutoring<br/>Platform"))

    %% ---- Learner ----
    L ==>|"• registration, email verification, login,<br/>&nbsp;&nbsp;password reset &amp; profile edits<br/>• browse, search, match, enrol &amp; class requests<br/>• pre/post-test answers &amp; abuse reports<br/>• chatbot messages &amp; notification reads"| P
    P ==>|"• anonymous ID &amp; session<br/>• class list, matches, tutor directory &amp; schedule<br/>• own class-request status<br/>• test scores, progress &amp; report outcomes<br/>• chatbot replies &amp; notifications"| L

    %% ---- Tutor ----
    T ==>|"• application, login &amp; profile edits<br/>• certification quiz answers &amp; question requests<br/>• class, session, session-test &amp;<br/>&nbsp;&nbsp;custom-question definitions<br/>• class-request acceptance &amp; class appeals<br/>• chatbot messages &amp; notification reads"| P
    P ==>|"• approval, anonymous ID &amp; session<br/>• qualifying quiz &amp; certification result<br/>• roster &amp; session-test results<br/>• open &amp; directed class requests<br/>• appeal decisions<br/>• chatbot replies &amp; notifications"| T

    %% ---- Admin ----
    P ==>|"• session<br/>• review queues &amp; analytics<br/>• session-test results<br/>• audit log &amp; chatbot misses<br/>• chatbot replies &amp; notifications"| A
    A ==>|"• login &amp; password change<br/>• registration, account, class, appeal,<br/>&nbsp;&nbsp;request &amp; abuse-report decisions<br/>• certification review<br/>• question bank, catalogue &amp; assessment config<br/>• platform settings &amp; class recommendations<br/>• queries, chatbot messages &amp; notification reads"| P

    %% ---- Email ----
    P ==>|"• email-verification link<br/>• password-reset link"| M

    classDef ext fill:#F4F5F7,stroke:#5B5B66,stroke-width:1.5px,color:#1B1B1F;
    classDef proc fill:#EEF3FE,stroke:#2F6FED,stroke-width:2.5px,color:#1E4CA8;
    class L,T,A,M ext;
    class P proc;
```

### External entities

| Entity | Role in the system |
|---|---|
| **Student Learner** (`STUDENT_LEARNER`) | Registers, browses and enrols in classes, gets matched, posts class requests, takes session pre/post-tests and views progress, reports a tutor or class, and uses the chatbot. |
| **Student Tutor** (`STUDENT_TUTOR`) | Applies to tutor, earns per-topic certification, requests bank questions, creates classes and sessions, builds session tests (bank questions plus the tutor's own), fulfils class requests, appeals class moderation, and uses the chatbot. |
| **Administrator** (`ADMIN`) | Reviews registrations; moderates accounts, classes, requests and abuse reports; reviews certifications and appeals; maintains the catalogue, question bank and assessment config; recommends classes to learners; sets platform settings; reads analytics, the audit log and chatbot misses. |
| **Email / SMTP Service** | Outside service (`src/lib/mail.ts`) that delivers email-verification links and password-reset links. Delivery to the user's inbox is outside the system boundary. |

---

## Level 1 — Decomposition

Process 0 split into the ten processes the platform runs. Each one is a
separate module. The numbering is reused in the presentation speaker notes.

The full Level 1 has 128 flows, too many to read on one slide. It is split into three
**views**, one per group of processes. Each flow belongs to exactly one view, because every flow
has exactly one process at one end. Present the views. The full diagram below is the master
it is generated from (`python3 split-level1.py dfd-level1.mmd`, then render each `dfd-level1{a,b,c}.mmd`).

| View | Processes | Image |
|---|---|---|
| A | 1.0 Registration/Auth/Profile · 2.0 Administration · 8.0 Notifications | ![View A](dfd-level1a.png) |
| B | 3.0 Certification · 4.0 Classes & Sessions · 5.0 Discovery & Enrolment · 6.0 Class Requests | ![View B](dfd-level1b.png) |
| C | 7.0 Session Testing & Progress · 9.0 Abuse Reporting · 10.0 Chatbot | ![View C](dfd-level1c.png) |

Full master diagram:

![Level 1 DFD](dfd-level1.png)

```mermaid
%%{init: {"layout": "elk", "flowchart": {"curve": "basis", "nodeSpacing": 45, "rankSpacing": 70}} }%%
flowchart TB
    %% ================= Katuwang — Level 1 DFD =================
    %% ["…"] external entity    (("…")) process    [( "…" )] data store
    %% Every Level 0 flow is decomposed here (balanced). Every data store has
    %% at least one inbound and one outbound flow. Every notification writer is drawn.

    L["Student<br/>Learner"]
    T["Student<br/>Tutor"]
    A["Administrator"]
    MAIL["Email / SMTP<br/>Service"]

    P1(("1.0<br/>Registration,<br/>Authentication<br/>&amp; Profile"))
    P2(("2.0<br/>Account &amp; Platform<br/>Administration"))
    P3(("3.0<br/>Tutor Topic<br/>Certification"))
    P4(("4.0<br/>Class &amp; Session<br/>Management"))
    P5(("5.0<br/>Class Discovery<br/>&amp; Enrolment"))
    P6(("6.0<br/>Class<br/>Requests"))
    P7(("7.0<br/>Session Pre/Post<br/>Testing &amp; Progress"))
    P8(("8.0<br/>Notification<br/>Delivery"))
    P9(("9.0<br/>Abuse<br/>Reporting"))
    P10(("10.0<br/>Chatbot<br/>Assistant"))

    DS1[("DS1 · Users, Profiles &amp; Tokens")]
    DS2[("DS2 · Subjects &amp; Topics")]
    DS3[("DS3 · Topic Certifications")]
    DS4[("DS4 · Question Bank &amp; Attempts")]
    DS5[("DS5 · Tutor Classes &amp; Sessions")]
    DS6[("DS6 · Class Enrolments")]
    DS7[("DS7 · Class Requests")]
    DS8[("DS8 · Session Tests &amp; Attempts")]
    DS9[("DS9 · Class Appeals")]
    DS10[("DS10 · Notifications")]
    DS11[("DS11 · Audit Log")]
    DS12[("DS12 · Platform &amp; Assessment Settings")]
    DS13[("DS13 · Class Recommendations")]
    DS14[("DS14 · Abuse Reports")]
    DS15[("DS15 · Chatbot Misses")]

    %% ---- 1.0 Registration, Authentication & Profile ----
    L -->|"registration / email verification / login / password reset / profile edits"| P1
    T -->|"tutor application / login / profile edits"| P1
    A -->|"login / change password"| P1
    DS12 -->|"registrationOpen, approval &amp; verification flags"| P1
    DS1 -->|"credentials, status, token hashes"| P1
    P1 -->|"account (PENDING if approval on) + anonymous ID + tokens + profile"| DS1
    P1 -->|"verification link / password-reset link"| MAIL
    P1 -->|"session (JWT) + anonymous ID"| L
    P1 -->|"session (JWT) + anonymous ID"| T
    P1 -->|"session (JWT)"| A

    %% ---- 2.0 Account & Platform Administration ----
    A -->|"registration / account / class / appeal decisions"| P2
    A -->|"question bank, catalogue, question-request resolution, settings, class recommendation"| P2
    A -->|"analytics, audit &amp; chatbot-miss queries"| P2
    DS1 -->|"registration &amp; account queue"| P2
    DS5 -->|"class review queue &amp; metrics"| P2
    DS9 -->|"pending appeals"| P2
    DS4 -->|"bank questions + open question requests"| P2
    DS13 -->|"existing recommendations"| P2
    DS11 -->|"action history"| P2
    DS15 -->|"unmatched chatbot queries"| P2
    DS6 -->|"enrolled learners (to notify on ban)"| P2
    DS7 -->|"requests linked to a banned class"| P2
    P2 -->|"status ACTIVE / DECLINED / SUSPENDED / BANNED"| DS1
    P2 -->|"subject &amp; topic catalogue"| DS2
    P2 -->|"bank questions + options; request resolution"| DS4
    P2 -->|"class status + reason (reinstated on approved appeal)"| DS5
    P2 -->|"appeal outcome"| DS9
    P2 -->|"platform + assessment config"| DS12
    P2 -->|"class recommendation"| DS13
    P2 -->|"linked requests &rarr; OPEN on class ban"| DS7
    P2 -->|"moderation action record"| DS11
    P2 -->|"decision &amp; recommendation notices"| DS10
    P2 -->|"review queues, analytics, audit log, chatbot misses"| A

    %% ---- 3.0 Tutor Topic Certification ----
    T -->|"certification request, quiz answers, question request"| P3
    A -->|"certify / reject + note"| P3
    DS3 -->|"existing certification rows"| P3
    DS4 -->|"question set (origin = BANK)"| P3
    DS12 -->|"question count, pass %, min bank size, auto-certify flag"| P3
    P3 -->|"attempt + graded items; question request"| DS4
    P3 -->|"row PENDING &rarr; CERTIFIED / REJECTED"| DS3
    P3 -->|"certification decision record"| DS11
    P3 -->|"certification-decided / new question-request notices"| DS10
    P3 -->|"qualifying quiz + result"| T
    P3 -->|"certification queue"| A

    %% ---- 4.0 Class & Session Management ----
    T -->|"class + session definitions, status changes, class appeal"| P4
    DS2 -->|"valid subject / topic"| P4
    DS3 -->|"CERTIFIED topics (only if certification gate is on)"| P4
    DS12 -->|"certification-gate flag"| P4
    DS1 -->|"next class code (IdCounter)"| P4
    DS6 -->|"roster"| P4
    DS7 -->|"requests linked to the class"| P4
    DS9 -->|"open appeal + decision"| P4
    P4 -->|"classes + class-topics + sessions + status"| DS5
    P4 -->|"class-code counter"| DS1
    P4 -->|"linked requests &rarr; FULFILLED on complete, OPEN on cancel / delete"| DS7
    P4 -->|"class appeal (PENDING)"| DS9
    P4 -->|"class cancelled / completed, request fulfilled / reopened, post-test open, new-appeal notices"| DS10
    P4 -->|"roster (anonymised) + appeal status"| T

    %% ---- 5.0 Class Discovery & Enrolment ----
    L -->|"browse / search / auto-match + enrol / unenrol"| P5
    DS5 -->|"open classes + sessions + status"| P5
    DS2 -->|"subject / topic list"| P5
    DS1 -->|"tutor directory (anonymised)"| P5
    DS3 -->|"tutor's certified topics"| P5
    DS6 -->|"seats taken + own enrolments"| P5
    DS12 -->|"matchingEnabled, showTutorRealNames"| P5
    P5 -->|"enrol / withdraw row"| DS6
    P5 -->|"linked request ACCEPTED &harr; ENROLLED"| DS7
    P5 -->|"new-enrolment / enrolment-dropped notices"| DS10
    P5 -->|"ranked classes / matches / directory"| L

    %% ---- 6.0 Class Requests ----
    L -->|"class request (topics + availability slots) / cancel"| P6
    T -->|"accept + new class definition"| P6
    A -->|"cancel / reopen request"| P6
    DS7 -->|"open / directed requests"| P6
    DS3 -->|"tutor's CERTIFIED topics"| P6
    DS12 -->|"matchingEnabled"| P6
    DS2 -->|"valid subject / topic"| P6
    DS1 -->|"next class code (IdCounter)"| P6
    P6 -->|"request + topics + slots; status OPEN / ACCEPTED / CANCELLED"| DS7
    P6 -->|"class created from request"| DS5
    P6 -->|"class-code counter"| DS1
    P6 -->|"admin moderation record"| DS11
    P6 -->|"directed / accepted / reopened notices"| DS10
    P6 -->|"own requests + status"| L
    P6 -->|"matching open + directed requests"| T
    P6 -->|"request list"| A

    %% ---- 7.0 Session Pre/Post Testing & Progress ----
    T -->|"session-test definition, question set, custom questions, open / close"| P7
    L -->|"PRE answers / POST answers"| P7
    A -->|"results query (read-only)"| P7
    DS4 -->|"bank + tutor's own questions"| P7
    DS5 -->|"session status (PRE before, POST after COMPLETED)"| P7
    DS6 -->|"enrolment check"| P7
    DS8 -->|"tests, attempts, items"| P7
    DS12 -->|"sessionTestsEnabled"| P7
    P7 -->|"tutor-authored questions (origin = TUTOR)"| DS4
    P7 -->|"tests + attempts (kind PRE / POST)"| DS8
    P7 -->|"pre-test open / pre-test taken notices"| DS10
    P7 -->|"score + feedback + progress"| L
    P7 -->|"class pre &rarr; post results (anonymised)"| T
    P7 -->|"results"| A

    %% ---- 8.0 Notification Delivery ----
    DS10 -->|"recent rows + unread count"| P8
    L -->|"fetch / mark read"| P8
    T -->|"fetch / mark read"| P8
    A -->|"fetch / mark read"| P8
    P8 -->|"read timestamp"| DS10
    P8 -->|"notification list + unread badge"| L
    P8 -->|"notification list + unread badge"| T
    P8 -->|"notification list + unread badge"| A

    %% ---- 9.0 Abuse Reporting ----
    L -->|"report on tutor / class + violations"| P9
    A -->|"resolve / dismiss + note"| P9
    DS6 -->|"enrolment check"| P9
    DS1 -->|"reported tutor (anonymised)"| P9
    DS5 -->|"reported class"| P9
    DS14 -->|"report queue + own reports"| P9
    P9 -->|"report + violations; status"| DS14
    P9 -->|"report review record"| DS11
    P9 -->|"new-report / reviewed notices"| DS10
    P9 -->|"own reports + outcome"| L
    P9 -->|"report queue"| A

    %% ---- 10.0 Chatbot Assistant ----
    L -->|"chat message"| P10
    T -->|"chat message"| P10
    A -->|"chat message"| P10
    DS1 -->|"user role + grade"| P10
    DS5 -->|"classes to recommend"| P10
    DS12 -->|"chatbotEnabled + feature flags"| P10
    P10 -->|"unmatched query"| DS15
    P10 -->|"reply"| L
    P10 -->|"reply"| T
    P10 -->|"reply"| A

    classDef ext fill:#F4F5F7,stroke:#5B5B66,stroke-width:1.5px,color:#1B1B1F;
    classDef proc fill:#EEF3FE,stroke:#2F6FED,stroke-width:2.5px,color:#1E4CA8;
    classDef store fill:#FCF3E6,stroke:#E88C30,stroke-width:1.3px,color:#1B1B1F;
    class L,T,A,MAIL ext;
    class P1,P2,P3,P4,P5,P6,P7,P8,P9,P10 proc;
    class DS1,DS2,DS3,DS4,DS5,DS6,DS7,DS8,DS9,DS10,DS11,DS12,DS13,DS14,DS15 store;
```

### Process catalogue

| # | Process | What it does | Portal / route group |
|---|---|---|---|
| 1.0 | Registration, Authentication & Profile | Learner self-registration and tutor application (both `PENDING` if approval is on); email verification; credential login (NextAuth JWT); forgot / reset / change password; profile edits; atomic anonymous-ID issue via `generateAnonymousId()`. | `/register`, `/api/register`, `/api/auth/*`, `/api/{learner,tutor}/profile`, `/api/*/profile/password` |
| 2.0 | Account & Platform Administration | Approves / declines registrations; suspends, bans or reactivates accounts; moderates classes (a ban reopens the class's linked requests and notifies its enrolled learners) and decides appeals; edits subjects and topics; authors bank questions and resolves question requests; recommends a class to a learner; sets platform and assessment config; reads analytics, the audit log and chatbot misses. | `/admin/users`, `/admin/registrations`, `/admin/classes`, `/admin/class-appeals`, `/admin/subjects`, `/admin/question-bank`, `/admin/settings`, `/admin/reports`, `/admin/audit-log`, `/admin/chatbot` |
| 3.0 | Tutor Topic Certification | The tutor requests certification per (subject, topic) and takes a qualifying quiz drawn from the bank (`origin = BANK`). The quiz is auto-graded against the pass % recorded when it started. An admin certifies or rejects with a note, or certification is automatic if `autoCertifyOnAssessmentPass` is on. The tutor can ask for more bank questions. | `/tutor/assessments`, `/api/tutor/topic-certifications`, `/api/tutor/assessments/*`, `/api/tutor/question-requests`, `/admin/assessment/certifications` |
| 4.0 | Class & Session Management | The tutor creates a `TutorClass` (subject, topics, capacity, schedule). This needs a `CERTIFIED` row per topic **only when `requireCertificationForClassCreation` is on**. The tutor then schedules, edits, completes or cancels sessions and classes, views the anonymised roster, and appeals a suspension or ban. Completing a class marks linked requests `FULFILLED`; cancelling or deleting it reopens them (`OPEN`). | `/tutor/classes`, `/tutor/classes/new`, `/api/tutor/classes/*`, `/api/tutor/classes/[classId]/appeal` |
| 5.0 | Class Discovery & Enrolment | The learner browses and searches open classes, and gets weighted matches (`src/lib/matching.ts`: topic overlap, certified topics, grade fit, schedule fit, how soon). The learner enrols or unenrols within capacity, which moves a linked request between `ACCEPTED` and `ENROLLED`. Also covers the anonymised tutor directory. | `/learner/classes`, `/learner/match`, `/learner/tutors`, `/api/classes`, `/api/search`, `/api/learner/match`, `/api/classes/[classId]/enroll` |
| 6.0 | Class Requests | The learner posts a `TopicRequest` (topics and availability slots) when no class fits, optionally directed at one tutor. A certified tutor accepts it by creating a class (`ACCEPTED`, with a new class code from `IdCounter`). The learner can cancel; an admin can cancel or reopen. | `/learner/requests`, `/tutor/requests`, `/api/learner/topic-requests`, `/api/tutor/topic-requests/[id]/accept`, `/admin/topic-requests` |
| 7.0 | Session Pre/Post Testing & Progress | The tutor builds one `SessionTest` per `ClassSession` from bank questions plus the tutor's own (`origin = TUTOR`). An enrolled learner takes the same set as a `PRE` attempt (before the session is completed) and a `POST` attempt (after). Shows the per-question pre→post change and the learner's progress page. | `/tutor/classes/[classId]/sessions/[sessionId]/test`, `/api/tutor/questions`, `/api/learner/session-test-attempts/*`, `/learner/progress`, `/admin/session-tests` |
| 8.0 | Notification Delivery | Serves each user their recent `Notification` rows (read and unread) and the unread badge count, and marks them read. In-app only, with no scheduler or push. | `/api/notifications`, `/api/notifications/read`, `/{role}/notifications` |
| 9.0 | Abuse Reporting | An enrolled learner reports a tutor or a class, ticking violation types. Admins are notified, and an admin resolves or dismisses it with a note. | `/learner/reports`, `/api/learner/reports`, `/admin/abuse-reports`, `/api/admin/abuse-reports/*` |
| 10.0 | Chatbot Assistant | A deterministic intent/FAQ responder (no LLM) for all three roles. It can recommend classes and logs queries it can't match. | `/api/chatbot`, `src/lib/chatbot/*` |

### Data store → Prisma model map

| Store | Prisma model(s) |
|---|---|
| DS1 Users, Profiles & Tokens | `User`, `TutorProfile`, `IdCounter`, `PasswordResetToken`, `VerificationToken` |
| DS2 Subjects & Topics | `Subject`, `Topic` |
| DS3 Topic Certifications | `TopicCertification` |
| DS4 Question Bank & Attempts | `AssessmentQuestion`, `AssessmentOption`, `AssessmentAttempt`, `AssessmentAttemptItem`, `QuestionRequest` |
| DS5 Tutor Classes & Sessions | `TutorClass`, `ClassTopic`, `ClassSession` |
| DS6 Class Enrolments | `ClassEnrollment` |
| DS7 Class Requests | `TopicRequest`, `TopicRequestTopic`, `TopicRequestSlot` |
| DS8 Session Tests & Attempts | `SessionTest`, `SessionTestQuestion`, `SessionTestAttempt`, `SessionTestAttemptItem` |
| DS9 Class Appeals | `ClassAppeal` |
| DS10 Notifications | `Notification` |
| DS11 Audit Log | `AuditLog` |
| DS12 Platform & Assessment Settings | `PlatformSetting` (including the assessment-config keys) |
| DS13 Class Recommendations | `ClassRecommendation` |
| DS14 Abuse Reports | `Report`, `ReportViolation` |
| DS15 Chatbot Misses | `ChatbotMiss` |

All 32 Prisma models are covered, and each belongs to exactly one store.

### Traceability (Design Review Checklist)

- **Every data store maps to a real entity.** See the table above.
- **Every process maps to an architecture component.** Each row's route group
  is a slice of the modular-monolith app on the architecture slide (Route
  Handlers under `src/app/api/**` plus the matching portal pages).
- **Every refinement traces to a panel recommendation.** Panel recommendation R1 (model
  the tutor certification lifecycle) is process **3.0**, with store **DS3**
  and the optional eligibility gate `DS3 → 4.0` (enabled by
  `requireCertificationForClassCreation`). Before the refinement this was a
  single boolean on `DS1`: no `DS3` and no gate.
