# DFD Level 1 — System Decomposition

Process 0 split into the seven modules. Each process is broken down further, at Levels 2 and 3, in its own `mN-*.md` file.
Notation, externals and data stores: [README.md](README.md).

| Process | Module | API routes |
|---|---|---|
| 1.0 | Manage Users & Accounts | `register`, `auth/*`, `account`, `user/*`, `{learner,tutor,admin}/profile*`, `notifications*`, `contact`, `admin/registrations*`, `admin/users*`, `admin/admins*`, `admin/contact-messages*`, `uploadthing` |
| 2.0 | Manage Classes & Sessions | `classes*`, `tutor/classes*` (not tests), `tutor/schedule`, `tutor/students`, `certificates*`, `internal/certificate-jobs`, `admin/completion-certificates/*`, `admin/classes*` (not recommendations), `admin/class-appeals*`, `tutor/classes/[id]/appeal`, `{learner,tutor}/reports`, `admin/abuse-reports*` |
| 3.0 | Match Tutors & Requests | `learner/match`, `learner/tutors`, `search`, `learner/topic-requests*`, `tutor/topic-requests*`, `admin/topic-requests*`, `admin/classes/[id]/recommendations` |
| 4.0 | Assess Tutors & Learners | `tutor/assessments*`, `tutor/topic-certifications`, `tutor/question-bank`, `tutor/questions*`, `tutor/question-requests`, `tutor/classes/[id]/sessions/[id]/test*`, `tutor/classes/[id]/test-results`, `learner/classes/[id]/*test*`, `learner/session-test-attempts*`, `learner/progress`, `admin/assessment-*`, `admin/certifications*` (not migrate), `admin/question-requests*`, `admin/session-tests*` |
| 5.0 | Answer Chatbot Questions | `chatbot`, `admin/chatbot-misses` |
| 6.0 | Produce Analytics & Administer Platform | `admin/reports`, `admin/report`, `learner/report`, `tutor/report`, `admin/audit-log`, `admin/settings` |
| 7.0 | Maintain Curriculum Catalog | `subjects`, `admin/subjects*`, `admin/topics/*`, `admin/certifications/migrate-catalog` |

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E6["E6 File Storage (UploadThing)"]:::ext
    E7["E7 Job Scheduler"]:::ext

    P1("1.0<br/>Manage Users & Accounts"):::proc
    P2("2.0<br/>Manage Classes & Sessions"):::proc
    P3("3.0<br/>Match Tutors & Requests"):::proc
    P4("4.0<br/>Assess Tutors & Learners"):::proc
    P5("5.0<br/>Answer Chatbot Questions"):::proc
    P6("6.0<br/>Produce Analytics &<br/>Administer Platform"):::proc
    P7("7.0<br/>Maintain Curriculum Catalog"):::proc

    D1[("D1 Users")]:::store
    D2[("D2 Auth Tokens")]:::store
    D3[("D3 Notifications")]:::store
    D4[("D4 Contact Messages")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D9[("D9 Completion Certificates")]:::store
    D10[("D10 Class Appeals")]:::store
    D11[("D11 Abuse Reports")]:::store
    D12[("D12 Topic Requests")]:::store
    D13[("D13 Class Recommendations")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D17[("D17 Question Requests")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D20[("D20 Chatbot Misses")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store
    D23[("D23 Seed Rebuild Archive")]:::store
    D24[("D24 Rate-limit Counters")]:::store

    %% ── 1.0 Manage Users & Accounts ──
    E1 -->|"registration, credentials, codes,<br/>recovery requests, contact message"| P1
    P1 -->|"account status, prompts"| E1
    E2 -->|"profile and password changes,<br/>notification reads, account deletion"| P1
    P1 -->|"profile, notifications"| E2
    E3 -->|"profile and password changes,<br/>notification reads, account deletion"| P1
    P1 -->|"profile, notifications"| E3
    E4 -->|"registration decisions, account actions,<br/>admin accounts, contact handling"| P1
    P1 -->|"registration queue, user lists,<br/>contact messages, notifications"| E4
    P1 -->|"verification codes, recovery codes<br/>and links, admin set-up link"| E5
    E6 -->|"uploaded picture URL and key"| P1
    P1 -->|"delete picture request"| E6
    D1 -->|"account records"| P1
    P1 -->|"new and updated accounts"| D1
    D2 -->|"token and challenge hashes"| P1
    P1 -->|"issued and used tokens"| D2
    D3 -->|"user notifications"| P1
    P1 -->|"read marks, new notifications"| D3
    D4 -->|"contact messages"| P1
    P1 -->|"new and handled messages"| D4
    D6 -->|"tutor's classes"| P1
    D14 -->|"authored questions"| P1
    D9 -->|"issued certificates"| P1
    P1 -->|"detached records on account deletion"| D10
    P1 -->|"detached records on account deletion"| D11
    P1 -->|"detached records on account deletion"| D12
    P1 -->|"detached records on account deletion"| D13
    P1 -->|"detached records on account deletion"| D17
    P1 -->|"detached records on account deletion"| D20
    P1 -->|"moderation entries"| D21
    D22 -->|"registration and email settings"| P1
    D24 -->|"limit windows"| P1
    P1 -->|"hit counts"| D24

    %% ── 2.0 Manage Classes & Sessions ──
    E2 -->|"enroll / unenroll, abuse report"| P2
    P2 -->|"class list, my classes,<br/>certificate PDFs, my reports"| E2
    E3 -->|"class and session details,<br/>completion, appeal, learner report"| P2
    P2 -->|"classes, rosters, schedule,<br/>students, my reports"| E3
    E4 -->|"class moderation, appeal and report<br/>decisions, certificate retry"| P2
    P2 -->|"class list, appeals, abuse reports"| E4
    E7 -->|"certificate job trigger"| P2
    P2 -->|"job result"| E7
    P2 -->|"completion certificate email"| E5
    D1 -->|"learner and tutor records"| P2
    P2 -->|"class code counter"| D1
    D5 -->|"subjects and topics"| P2
    D6 -->|"class records"| P2
    P2 -->|"new and updated classes,<br/>expired suspensions lifted"| D6
    D7 -->|"sessions"| P2
    P2 -->|"new and updated sessions"| D7
    D8 -->|"enrollments"| P2
    P2 -->|"enroll and withdraw records"| D8
    D9 -->|"certificates, pending jobs"| P2
    P2 -->|"issued certificates, email status"| D9
    D10 -->|"appeals"| P2
    P2 -->|"new and reviewed appeals"| D10
    D11 -->|"reports"| P2
    P2 -->|"new and reviewed reports"| D11
    D12 -->|"linked requests"| P2
    P2 -->|"requests fulfilled or reopened"| D12
    D16 -->|"tutor certifications"| P2
    D18 -->|"session tests"| P2
    P2 -->|"tests closed with session"| D18
    P2 -->|"notifications"| D3
    P2 -->|"moderation entries"| D21
    D22 -->|"feature switches"| P2

    %% ── 3.0 Match Tutors & Requests ──
    E2 -->|"match criteria, search terms,<br/>topic requests"| P3
    P3 -->|"ranked matches, tutors,<br/>search results, request status"| E2
    E3 -->|"request acceptance, search terms"| P3
    P3 -->|"open and directed requests,<br/>search results"| E3
    E4 -->|"request moderation, class<br/>recommendation, search terms"| P3
    P3 -->|"request queue, recommendations,<br/>search results"| E4
    D1 -->|"tutor and learner records"| P3
    P3 -->|"class codes"| D1
    D5 -->|"subjects and topics"| P3
    D6 -->|"classes and topics"| P3
    P3 -->|"class created from request,<br/>expired suspensions lifted"| D6
    D7 -->|"session times"| P3
    P3 -->|"sessions of class created from request"| D7
    D8 -->|"enrollments and seat counts"| P3
    D12 -->|"topic requests"| P3
    P3 -->|"new, edited, accepted requests, history"| D12
    D13 -->|"recommendations"| P3
    P3 -->|"new recommendations"| D13
    D16 -->|"tutor certifications"| P3
    P3 -->|"notifications"| D3
    P3 -->|"moderation entries"| D21
    D22 -->|"matching settings"| P3
    D24 -->|"limit windows"| P3
    P3 -->|"hit counts"| D24

    %% ── 4.0 Assess Tutors & Learners ──
    E3 -->|"quiz answers, certification requests,<br/>own questions, question requests,<br/>session test drafts and status"| P4
    P4 -->|"quiz results, certifications,<br/>question bank, test results"| E3
    E2 -->|"pre/post-test answers"| P4
    P4 -->|"tests, scores, progress"| E2
    E4 -->|"question edits and reviews,<br/>certification and request decisions,<br/>assessment settings"| P4
    P4 -->|"attempts, certifications, coverage,<br/>question requests, test results"| E4
    D1 -->|"tutor and learner records"| P4
    D5 -->|"subjects and topics"| P4
    D6 -->|"classes"| P4
    D7 -->|"sessions"| P4
    D8 -->|"enrollments"| P4
    D14 -->|"questions and options"| P4
    P4 -->|"new, versioned, reviewed questions"| D14
    D15 -->|"attempts"| P4
    P4 -->|"started and graded attempts"| D15
    D16 -->|"certifications"| P4
    P4 -->|"requested and decided certifications"| D16
    D17 -->|"question requests"| P4
    P4 -->|"new and resolved requests"| D17
    D18 -->|"session tests"| P4
    P4 -->|"test drafts, questions, status"| D18
    D19 -->|"test attempts"| P4
    P4 -->|"started and submitted attempts"| D19
    P4 -->|"notifications"| D3
    P4 -->|"moderation entries"| D21
    D22 -->|"quiz settings, test switch"| P4
    P4 -->|"assessment settings"| D22

    %% ── 5.0 Answer Chatbot Questions ──
    E2 -->|"chatbot question"| P5
    P5 -->|"chatbot reply"| E2
    E3 -->|"chatbot question"| P5
    P5 -->|"chatbot reply"| E3
    E4 -->|"miss filters"| P5
    P5 -->|"unanswered questions"| E4
    D1 -->|"user role and grade"| P5
    D5 -->|"subjects"| P5
    D6 -->|"open classes"| P5
    D7 -->|"session times"| P5
    D8 -->|"enrollments and seat counts"| P5
    D16 -->|"tutor certified topics"| P5
    D20 -->|"logged misses"| P5
    P5 -->|"unanswered question"| D20
    D22 -->|"chatbot switch"| P5
    D24 -->|"limit windows"| P5
    P5 -->|"hit counts"| D24

    %% ── 6.0 Produce Analytics & Administer Platform ──
    E2 -->|"report date range, format"| P6
    P6 -->|"learner report PDF/CSV"| E2
    E3 -->|"report date range, format"| P6
    P6 -->|"tutor report PDF/CSV"| E3
    E4 -->|"chart filters, report range,<br/>settings changes"| P6
    P6 -->|"analytics, admin report,<br/>audit log, settings"| E4
    D1 -->|"user counts"| P6
    D6 -->|"classes"| P6
    D7 -->|"sessions"| P6
    D8 -->|"enrollments"| P6
    D9 -->|"certificates"| P6
    D15 -->|"qualifying attempts"| P6
    D16 -->|"certifications"| P6
    D18 -->|"session tests"| P6
    D19 -->|"test attempts"| P6
    D21 -->|"audit entries"| P6
    D22 -->|"settings"| P6
    P6 -->|"changed settings"| D22

    %% ── 7.0 Maintain Curriculum Catalog ──
    E2 -->|"subject list request"| P7
    P7 -->|"subjects and topics"| E2
    E3 -->|"subject list request"| P7
    P7 -->|"subjects and topics"| E3
    E4 -->|"subject list request, subject<br/>and topic edits, catalog migration"| P7
    P7 -->|"catalog, migration summary"| E4
    D1 -->|"admin record"| P7
    D5 -->|"subjects and topics"| P7
    P7 -->|"new, renamed, removed entries"| D5
    D6 -->|"class topics in use"| P7
    P7 -->|"renamed topic names"| D6
    D7 -->|"session topics"| P7
    P7 -->|"renamed topic names"| D7
    D12 -->|"requested topics"| P7
    P7 -->|"renamed topic names"| D12
    D14 -->|"questions"| P7
    P7 -->|"renamed topic names"| D14
    D15 -->|"attempts"| P7
    P7 -->|"renamed topic names"| D15
    D16 -->|"certifications"| P7
    P7 -->|"renamed or migrated certifications"| D16
    D17 -->|"question requests"| P7
    P7 -->|"renamed topic names"| D17
    D23 -->|"rebuild archive"| P7
    P7 -->|"pre-migration backup"| D23
    P7 -->|"moderation entries"| D21
```

## Notes

- The Level-1 flows above are what the Level-2 diagrams must balance against (same externals and stores per process).
- Notifications (D3) are written by 1.0–4.0 and read back to users only through 1.0 (bell, list, mark read).
