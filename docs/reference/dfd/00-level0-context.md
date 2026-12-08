# DFD Level 0 — Context Diagram

The whole platform is one process. It shows what each external entity sends to Katuwang and gets back.
Notation and IDs: [README.md](README.md).

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111

    E1["E1 Guest / Applicant"]:::ext
    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext
    E5["E5 Email Service"]:::ext
    E6["E6 File Storage (UploadThing)"]:::ext
    E7["E7 Job Scheduler"]:::ext

    P0("0<br/>Katuwang Peer Tutoring Platform"):::proc

    E1 -->|"registration details, sign-in credentials,<br/>verification codes, recovery requests,<br/>new password, contact message"| P0
    P0 -->|"account status, verification and<br/>recovery prompts, subject list"| E1

    E2 -->|"profile updates, enroll/unenroll,<br/>match criteria, topic requests,<br/>pre/post-test answers, abuse reports,<br/>chatbot questions"| P0
    P0 -->|"class listings and matches, schedule,<br/>test results and progress, completion<br/>certificate PDFs, learner report,<br/>notifications, chatbot replies"| E2

    E3 -->|"class and session details, quiz answers,<br/>certification requests, questions and<br/>session tests, request acceptance,<br/>appeals, learner reports, chatbot questions"| P0
    P0 -->|"rosters, schedule, quiz results,<br/>certification status, test results,<br/>tutor report, notifications, chatbot replies"| E3

    E4 -->|"registration decisions, moderation actions,<br/>catalog and question-bank edits,<br/>certification reviews, recommendations,<br/>platform settings, admin accounts"| P0
    P0 -->|"review queues, analytics and reports,<br/>audit log, chatbot misses,<br/>contact messages, notifications"| E4

    P0 -->|"verification codes, recovery codes and links,<br/>admin set-up links, completion certificates"| E5
    E6 -->|"uploaded picture URL and key"| P0
    P0 -->|"delete picture request"| E6
    E7 -->|"certificate job trigger"| P0
    P0 -->|"job result"| E7
```

## Notes

- E2, E3 and E4 also use every Guest flow (sign-in, recovery) once they have accounts. Those flows are drawn once, from E1.
- Email is send-only. The platform never reads mail.
- The picture file goes from the browser straight to UploadThing (E6). Katuwang only receives the upload callback, and asks E6 to delete old pictures.
