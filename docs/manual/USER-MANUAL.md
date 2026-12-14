# Katuwang — User Manual

Katuwang (Tagalog for *"helper"* / *"partner"*) is a free peer-tutoring platform
for Grades 7–12 students of Taysan Resettlement Integrated School (TRIS).
**Student tutors** volunteer to teach; **student learners** join their classes or
ask for help on a topic; **administrators** keep the platform safe and running.
Nothing on Katuwang costs money.

This manual is written for end users and reflects the app as built on
`feat/mariadb-encryption-at-rest` (CHANGELOG.md "Unreleased", December 2026). Sources:
`docs/reference/roles/*.md`, `docs/decisions/README.md`, `docs/explanation/password-recovery.md`,
`docs/explanation/certificates.md`, `CHANGELOG.md`, and the code
(portal sidebars in `src/app/{learner,tutor,admin}/layout.tsx`, forms, and
settings). Where a doc and the code disagreed, the code was followed.

---

## Contents

1. [Key ideas](#1-key-ideas)
2. [Getting started](#2-getting-started) — register, sign in, account screens, passwords, contacting an admin
3. [Finding your way around](#3-finding-your-way-around) — sidebar, search, notifications, dark mode, chatbot, help
4. [Your profile and account](#4-your-profile-and-account)
5. [Learner guide](#5-learner-guide)
6. [Tutor guide](#6-tutor-guide)
7. [Administrator guide](#7-administrator-guide)
8. [Privacy](#8-privacy)
9. [Troubleshooting](#9-troubleshooting)
10. [Glossary](#10-glossary)

---

## 1. Key ideas

| Term | Meaning |
|---|---|
| **Anonymous ID** | Every student gets one at sign-up: `STU-0001` for learners, `TUT-0001` for tutors. Learners and tutors identify each other by this ID, never by real name or email. |
| **Class** | A course run by one tutor: a subject, one or more topics, a capacity (1–10), a location and/or a meeting link, and one roster. Each class has a code like `C-0001`. |
| **Session** | One scheduled meeting inside a class, covering one of the class's topics. A class can have many sessions. |
| **1-on-1 vs. group** | A class with capacity 1 is 1-on-1; anything larger is a group class. |
| **Enrollment** | Joining a class. You always join (and leave) the *whole* class, never a single session. |
| **Grade rule** | A tutor teaches students at their own grade or below. A learner sees classes from tutors at the learner's grade or higher, aimed at that grade or higher (or open to any grade). |
| **Certification** | A tutor's approval to teach a specific topic, earned by passing that topic's qualifying quiz. Certified topics show as **verified** to learners. |
| **Class request** | A learner's "I need help with this" post, used when no class fits. A tutor accepts it by creating a class for it. |
| **Pre-test / post-test** | A short, ungraded quiz on one session, taken before and after, so you can see what you learned. |
| **Certificate** | A PDF certificate of completion a learner receives when their tutor finishes a class. Each has an ID like `KTW-…`. |

---

## 2. Getting started

### 2.1 Register

1. Open the site and choose **Register**, then pick **Learner** or **Tutor**. Any
   Grade 7–12 student can register as either.
2. Fill in: first and last name, **LRN** (your 12-digit Learner Reference
   Number, digits only), your **adviser teacher's name**, grade level, section,
   email, an optional **recovery email**, contact info, and a password (at least
   8 characters; very common passwords are refused) typed twice.
3. Tick the consent box (it links to the **Privacy Policy**) and submit.
4. You're shown your anonymous ID (`STU-XXXX` or `TUT-XXXX`).

Names are tidied automatically (e.g. `juan dela cruz` → `Juan Dela Cruz`).
Registration can fail if:

- registration is **closed** by an admin;
- the school only accepts certain **email domains** — the error names the allowed ones;
- the email is already registered.

### 2.2 Before your first sign-in

Depending on the admin's settings, one or both of these may apply:

| You see | What it means | What to do |
|---|---|---|
| **Check your email / Verify email** | Email verification is on. | Enter the **6-digit code** emailed to you (valid 10 minutes). Use **Resend** for a fresh code. |
| **Pending approval** | An admin must approve new accounts. | Wait — you get an email once an admin approves or declines your account. |
| **Account declined** | An admin declined your registration. | The screen shows the reason. Use **Contact an administrator** if you think it's a mistake. |

Email verification is checked first, then approval.

### 2.3 Sign in and out

- Go to **Log in** and enter your email and password. You land on your portal:
  `/learner`, `/tutor`, or `/admin`.
- Sign out from the bottom of the sidebar.
- A **suspended** or **banned** account can't sign in. A time-limited suspension
  lifts by itself when it ends. If you're suspended while signed in, you're
  signed out and the login page tells you why.

### 2.4 Forgot your password

1. On the login page choose **Forgot password**, enter your sign-in (primary)
   email and click **Continue**.
2. Enter the **8-digit code** sent to that email (valid 15 minutes, 5 tries) and
   click **Verify code**. If you saved and verified a recovery email, click
   **Send code to backup email** to get the code there instead. **Resend code**
   is available after 60 seconds.
3. On **Choose a new password**, type the new password twice and save.
4. You're signed out on every device and taken back to the login page; sign in
   with the new password.

To **change** a password you know: learners and tutors use **Profile → Edit →
Change password**; admins use **Settings → My Account**.

### 2.5 Contact an administrator

Anyone can use the **Contact** page (`/contact`) without signing in — useful if
you're locked out, pending, declined, suspended or banned. It's linked from the
login page, the account-status pages and the site footer. Choose a category,
give your name and a reply email, and write 20–2,000 characters. Admins reply
by email. (Limit: 5 messages per hour.)

---

## 3. Finding your way around

All portals share one layout.

- **Sidebar** — your portal's pages, in collapsible groups. On a phone it opens
  as a slide-in menu.
- **Search** (top bar) — type at least 2 characters. Learners find open classes,
  tutors and topics; tutors find their own classes and topics; admins pick
  **Tutor**, **Student** or **Class** first.
- **Bell** — a red dot means unread notifications; click for the 8 most recent.
  The **Notifications** page has them all. Clicking one marks it read and opens
  it; **Mark all read** clears the rest.
- **Light / dark mode** — the theme switch in the top bar. Your choice is remembered on that device.
- **`?`** — opens **Help & FAQs**: quick links, step-by-step guides, searchable FAQ.
- **Avatar** — opens your profile (admins: Settings).
- **Chat assistant** (learners and tutors, bottom-right) — answers "how do I…"
  questions, links you to the right page, and recommends classes to learners. It
  understands common Taglish. It is a rule-based helper, not a generative AI: it
  won't do schoolwork. History stays in your browser. An admin can turn it off.
- **Toasts** — a short message at the corner confirms each action (enrolled,
  class created, session rescheduled, and so on).

---

## 4. Your profile and account

*Learners and tutors.* Click your avatar.

- **View** — real name, email, anonymous ID, grade level, section, contact info
  (tutors also see their certified topics).
- **Edit** — change **section**, **contact info** (a PH mobile
  number, saved as `09XXXXXXXXX`), and your **profile picture**.
- **Grade level** — you can't change it yourself. In the **Grade level** box,
  pick the new grade, add a reason if you like, and click **Ask for a grade
  change**. An admin checks it; you're notified when it is approved or not. You
  can cancel a request while it waits.
- **Profile picture** — images are resized and their location data removed. An
  admin may require a picture, or lock yours.
- **Recovery email** — add a backup address for password resets. You must verify
  it with a code before it can be used.
- **Change password** — needs your current password.
- **Delete your account** — permanent. Confirm with your password and type
  `DELETE`. Accounts that already have issued certificates can't be deleted.
- Your **name and email** can only be changed by an admin.

---

## 5. Learner guide

Sidebar: **Dashboard · Browse Classes · Find Tutors · My Classes · My Certificates ·
My Progress** (Main menu) · **Auto Match · Notifications** (Tools) · **My reports · Help & FAQs**
(Account).

**Dashboard** has **Browse classes** and **Auto match** buttons, four numbers
(your average gain from pre-test to post-test, sessions this week, enrolled
classes, topics to review), your week beside **Topics to review** (each with a
**Find a class** link), a chart of your pre-test and post-test score per topic
(filter by subject), your monthly activity and your certificates. Only you see
your scores.

### 5.1 Find and join a class

1. Open **Browse Classes**. You see published classes you can join: they still
   have an upcoming session, fit the grade rule, have an active tutor, and you
   aren't in them yet. Without filters, classes that suit you (your grade,
   subjects you've shown interest in, starting soon, seats left) come first.
2. Search by class code, topic or tutor ID; filter by subject or grade.
3. Open a class for its sessions, description, location / meeting link, and the
   tutor. Verified topics are marked.
4. Click **Enroll**. The class moves to **My Classes**.

Enrolling is refused if the class is full, has no upcoming session, or **a
session overlaps one of your other classes** — the message names the clashing
class, code, date and time.

### 5.2 My Classes and leaving a class

**My Classes** has **Open classes**, **Completed** and **Cancelled** tabs. To leave,
open the class and click **Unenroll** (only while it's still scheduled). You
leave the whole class. If a tutor unpublishes a class you're in, it shows "not
published yet" but you stay enrolled.

### 5.3 Find a tutor

**Find Tutors** → **Find Tutors** tab lists active tutors with at least one
verified topic (and at your grade or above): ID, grade and section, certified
subjects, verified classes, and next session. Filter by ID or by one or more
subjects.

A tutor's profile shows their grade, section, certified subjects, sessions
completed, "tutor since", a **This week** timetable, and their **Active** and
**Completed** classes. From there you can **Request a topic from this tutor** (a
directed class request) or **Report this tutor** (see 5.8).

### 5.4 Auto Match

1. Open **Auto Match**.
2. Choose subject, topics, grade level (pre-filled), 1-on-1 / group / either, and
   your preferred weekly time windows.
3. You get up to 20 joinable classes, ranked mostly by how many of your topics
   they cover, then by tutor certification, how much of the schedule fits your
   times, grade fit, and how soon they start. Classes that clash with your
   current classes are left out.
4. Open one and enroll as usual. Auto Match never enrolls you.

If nothing fits, **Request a class** opens the request form already filled in.

### 5.5 Class requests (Find Tutors → Request Tutor)

1. Open **Find Tutors** and switch to the **Request Tutor** tab (or use Auto
   Match's **Request a class**).
2. Pick subject and topics, grade level (you may ask at any grade; the lists
   follow it), optional time windows and an optional note.
3. Leave it **public** so any tutor certified in those topics can take it, or
   send it from a tutor's profile so only that tutor sees it.
4. Up to 10 open requests. You can **edit** an open request or **cancel** it.

| Status | Meaning |
|---|---|
| **Open** | Waiting for a tutor. |
| **Accepted** | A tutor created a class for you — **Review & enroll**. You are not enrolled automatically. |
| **Enrolled** | You joined that class. (Leaving puts it back to Accepted.) |
| **Fulfilled** | The class was completed. |
| **Cancelled** | You withdrew it, or an admin closed it. |

If the tutor cancels or deletes the class, the request re-opens and you're notified.

### 5.6 Pre-tests, post-tests and My Progress

1. When a tutor publishes a session test you're notified. Open the class and
   find **Session Tests**.
2. Take the **pre-test** before the session. You can leave and resume.
3. The **post-test** opens when the tutor posts it (you're notified). It has the
   same questions in a shuffled order.
4. If the test has a **time limit**, a countdown shows; refreshing doesn't reset
   it, and the test submits itself at zero. Late hand-ins are still graded and
   marked late.
5. After submitting, see your score, your answers and, on the post-test, your
   gain over the pre-test.

Tests are diagnostic only — no pass/fail, no grade. Text can't be copied while a
test is open. **My Progress** charts your pre/post scores (filter by class) with
your average gain, and lets you **download a progress report** (PDF or CSV, pick
a date range). Only you see your scores.

### 5.7 My Certificates

When your tutor **finishes** a class you're enrolled in, you receive a
certificate of completion — on **My Certificates** and by email to your sign-in
address. Each shows the certificate ID, class, subject and date. Download the
PDF there; if it says it's still being prepared, try again shortly.

### 5.8 Report a tutor or a class

- **Report this tutor** appears on a tutor's profile if you've joined one of
  their classes; **Report this class** appears on a class while you're enrolled.
- Tick at least one reason; **Other** needs at least 10 characters.
- Only admins see reports; the tutor never learns who reported. One pending
  report per tutor or class.
- When an admin reviews it you're notified; the notification opens **My
  reports** (Account in the sidebar) with the outcome (Resolved or Dismissed) and the admin's note.

### 5.9 Notifications you may get

Account approved (by email) · grade change approved or rejected · a tutor accepted your request · request re-opened or fulfilled
· a class was cancelled or completed · a pre-test or post-test opened · your
report was reviewed · an admin recommended a class to you (naming the grade,
tutor ID, topics and next session — you still decide whether to enroll).

---

## 6. Tutor guide

Sidebar: **Dashboard · Classes · Students** (Main menu) · **Requests · Assessments ·
Notifications** (Teaching) · **My reports · Help & FAQs** (Account).

**Dashboard** has **Download summary**, **Review requests** and **Create a class**
buttons, four numbers (average learner gain, hours taught this month, learners
enrolled, open class requests), your week beside **Worth re-teaching** (the
questions learners miss most), learner gain per topic, your classes by status
with seats filled, and enrollments and hours per week. Averages appear once at
least 3 learners have taken both tests.

### 6.1 Get certified for a topic (Assessments)

1. Open **Assessments** → **Topics** tab and click **Take assessment** on a topic
   you teach — or use **Any other topic** for one you don't teach yet (pass it and
   you're verified when you start teaching it).
2. Answer the quiz: single-answer multiple choice from the admin's question bank.
   The number of questions, pass mark and the **time limit** (15 minutes unless
   the admin changed it) are set by the admin. A countdown shows; each answer is
   saved as you pick it. When time runs out the quiz submits itself, and only
   answers saved before the limit count.
3. Grading is instant. If you pass you're either certified at once or marked
   **Pending** for an admin to confirm. If you don't pass you can retake. A
   certification you already hold is never taken away by a later attempt.
4. If a topic shows **Request questions**, the bank is too small; your request
   goes to the admins and you're notified when it's handled.
5. The **History** tab lists every attempt (Passed, Not passed, Waiting for review,
   Practice only) and each topic's status and feedback.

Certification marks the topic **verified** to learners, lets you accept class
requests on it and use the shared question bank for that topic in your session
tests, and — if the admin requires it — is needed before you can teach it.

### 6.2 Create a class

1. **Classes → Schedule a class** opens a full page.
2. Choose the subject (fixed afterwards), a target grade (your grade or lower,
   or open), topics, description and capacity (1–10).
3. Give a **location** (building/room) **or a meeting link** — at least one.
4. Add sessions: topic, date, **start and end time** (15 minutes to 4 hours).
   The form warns you before saving if a time has passed or overlaps one of your
   sessions, and names the clash.
5. Save; you land on the class page.

### 6.3 Manage a class

- **Class page** — sessions, description, location / link, roster (anonymous ID,
  grade, section), session-test progress and the class report.
- **Edit Class** page (from the session list or **Manage Class → Edit Class
  Info**) — add a session, reschedule, mark a session completed or cancelled,
  delete a scheduled session, and edit topics, description, capacity (not below
  enrollment), location and link.
- **Manage Class** menu:
  - **Publish / Unpublish** — hide the class from learners without cancelling (*Draft*).
  - **Finish class** — marks remaining sessions complete and **issues
    certificates to everyone currently enrolled**. A finished class can't be
    reopened. Linked class requests become Fulfilled.
  - **Cancel Class** — cancels remaining sessions; linked requests re-open.
  - **Delete Class** — only when nobody is enrolled.

### 6.4 Students

**Students** lists every learner in your classes (anonymous ID, grade, section,
classes). Filter by grade, section, subject, class or ID. A learner's page shows
their classes with you, an **At a glance** card and their **Session test
results** in your classes, and a **Report** button (see 6.8).

### 6.5 Class requests (Requests)

- **Sent to you** — requests a learner sent to you specifically.
- **Public** — open requests on topics you're certified in.
- **Accept & create class** — the class form opens pre-filled (subject locked,
  your certified matching topics ticked, first session at the learner's
  preferred time). Saving creates a published class and notifies the learner,
  who enrolls themselves.
- **Accepted by you** — your accepted requests and whether the learner has enrolled.

You can only accept requests on topics you're certified in.

### 6.6 Session pre/post-tests

1. On the class page, **Build test** on a session.
2. Add a title, instructions and an optional **time limit** (1–180 minutes),
   then questions: your own (new or saved) or, for topics you're certified in,
   from the admin bank. Reorder or remove while it's a draft.
3. **Publish** — locks the questions and opens the pre-test; learners are notified.
   You're notified as learners submit pre-tests.
4. **Publish post-test** when you're ready — this closes new pre-test starts and
   notifies learners. Finishing a session on its own does not post it.
5. **Close** the test to stop new attempts; results stay.
6. **Results** — per-question correct rates (pre vs post), a per-learner
   pre/post/gain table with drill-down, and averages.

Questions you write are private to you.

### 6.7 Reports

Download as PDF or CSV for a date range (default 90 days):

- **Class report** — on a class page: sessions, pre/post averages and gain, roster by ID.
- **Tutoring summary** — **Download summary** on the Dashboard: all classes, sessions, learners reached,
  average gain, quiz attempts and certified topics.

### 6.8 Report a learner (My reports)

On a learner's page in **Students**, click **Report** if they've joined one of
your classes. Choose reasons (e.g. disruptive behaviour, repeated absence,
academic dishonesty, harassment). One pending report per learner. Only admins
see it, and the learner isn't told who reported. **My reports** shows each
report's outcome; you're notified when it's reviewed.

### 6.9 If a class is suspended or banned

An appeal card appears on the class page. Write your reason (10–500 characters).
One appeal at a time. If approved, the class returns to scheduled; if rejected,
you may appeal again. A suspended or banned class can't be edited.

### 6.10 Notifications you may get

A request was directed to you · certification approved or rejected · your
question request was resolved or dismissed · a learner joined or left a class · a
learner submitted a pre-test · your appeal was decided · your report was reviewed ·
grade change approved or rejected.

---

## 7. Administrator guide

Sidebar: **Dashboard · Users · Registrations · Classes · Certificates · Class
requests** (Main menu) · **Class appeals · Abuse reports · Contact messages ·
Grade changes · Notifications · Chatbot** (Review) · **Question bank · Requests · Results · Tutor
certifications · Session tests** (Assessment) · **Subjects & topics · Settings ·
Help & FAQs** (General). **Super admins** also get **Audit log** and **Admins**
(Administration).

Admins see real names and emails because moderation needs them. Admin accounts
can't be moderated from the Users page. Every moderation action is recorded in
the audit log.

### 7.1 Dashboard and reports

- **Stat cards** (learners, tutors, scheduled classes, items waiting) and **Needs
  attention** links to each review queue.
- **Analytics** — enrollments (cards and trend), users by role / grade / status,
  classes by subject / status, certifications by status. **Each chart has its
  own filters** (period, grade, subject or role, as relevant) and Clear button.
- **Generate a report** — platform overview, users, classes, enrollments,
  session tests, certifications (super admins: audit log too); pick a date
  range and download PDF or CSV. Exports include real names and emails.

### 7.2 Users and registrations

- **Users** — search learners and tutors by name, email or ID; filter by role,
  status and grade. Open a user for their details and activity. **Suspend**
  (reason, optional number of days), **Ban**, or **Reactivate**. You can also
  lock a user's profile picture.
- **Registrations** (when approval is on) — **Approve**, or **Decline** with a
  reason the applicant will see. Either way the applicant gets an email.

### 7.3 Classes and certificates

- **Classes** — search by code, topic or tutor; filter by subject and status.
  **Suspend** (optional duration), **Ban**, or **Reinstate**. Banning re-opens
  linked class requests. From a class's page, **Recommend** it to a learner (once per
  learner); they're notified and decide themselves.
- **Certificates** — every certificate of completion. Search by learner or
  certificate ID; filter by class code, subject and issue date; download PDFs.
  If email delivery failed, fix the cause and click **Retry**.

### 7.4 Review queues

- **Class requests** — all requests; **Close** or **Re-open** (learner notified).
- **Class appeals** — Pending / Approved / Rejected. Approve to reinstate the
  class; reject with an optional note.
- **Abuse reports** — reports about tutors, classes and (from tutors) learners;
  filter by type. Reporters appear by anonymous ID only. **Resolve** or
  **Dismiss** with a note; the reporter is notified. This page doesn't suspend
  or ban — do that from Users or Classes.
- **Contact messages** — messages from the public contact form (count on the
  sidebar). Reply using the email link, then **Mark as handled**; **Reopen** if needed.
- **Grade changes** — learners' and tutors' requests to change grade level
  (count on the sidebar). Check against school records, then **Approve** (the
  grade changes) or **Reject** with an optional note.
- A notification about a report, appeal, contact message, question request or
  grade change opens that one item; click **Show all** to see the whole list.
- **Chatbot** — questions the assistant couldn't answer, grouped with counts.

### 7.5 Assessment

- **Question bank** — subject → topic → questions. Add single-answer questions
  (2–6 options). Once a question has been used it can only be retired, not edited
  or deleted. A coverage view shows which topics have enough questions.
- **Requests** — tutors asking for more questions; **Resolve** or **Dismiss**.
- **Results** — every tutor quiz attempt, with full answers.
- **Tutor certifications** — Pending / Certified / Rejected. Approve, or reject
  with feedback. Pending is only used when auto-certify is off.
- **Session tests** — read-only view of every tutor's session tests and results.

### 7.6 Subjects & topics

The catalogue (47 subjects, Grades 7–12) is editable: add, rename, reorder,
activate or deactivate subjects and topics. Renaming a topic updates it
everywhere. A subject in use can't be deleted — deactivate it.

### 7.7 Settings

| Setting | Default | Effect |
|---|---|---|
| Registration open | On | Off blocks new sign-ups. |
| Require admin approval for new registrations | Off | New accounts wait in **Registrations**. |
| Require email verification | Off | New accounts must enter an emailed code. ⚠ Turning it on also blocks existing unverified accounts. |
| Allowed email domains | Empty | Comma-separated list (e.g. `deped.gov.ph`). Empty = any domain. Existing accounts unaffected. |
| Profile picture requirement | Optional | Optional, tutors only, or all users. |
| Require certification for class creation | Off | Tutors may only teach topics they're certified in. |
| Class matching & class requests | On | Off disables Auto Match and class requests. |
| Show tutor real names to learners | Off | Shows tutors' real names and sections to learners. |
| Auto-certify tutors who pass an assessment | Off | On: passing certifies at once. Off: an admin confirms. |
| Chatbot assistant | On | Off hides the assistant. |
| Session pre/post-tests | On | Off stops new tests and attempts; results stay visible. |
| Questions per attempt / Pass mark (%) / Minimum bank size / Time limit (minutes) | 5 / 80 / 5 / 15 | Rules for the tutor qualifying quiz. Every attempt is timed (1–180 minutes). |

**My Account** on this page changes your own password.

### 7.8 Super admin only

- **Audit log** — every admin action: who, what, target, reason, when.
- **Admins** — list admins and super admins; **Create admin account** (name,
  email, contact); change an admin's status with an optional reason.

---

## 8. Privacy

Katuwang follows the Philippine Data Privacy Act (RA 10173):

- Learners and tutors never see each other's real names, emails or contact
  details. Learners see a tutor's anonymous ID, grade, section and teaching
  record; tutors see a learner's anonymous ID, grade and section.
- Learners can't see who else is in a class.
- Your real details are shown only to you and to admins.
- Reports are visible only to admins; the reported person never learns who filed them.
- Test scores are shown to you, your tutor (by anonymous ID) and admins — never
  to classmates, and there are no class averages on your progress page.
- Profile pictures have location data removed.
- Where the school's server has it switched on, the database is also encrypted
  on disk (see `docs/guides/database-encryption.md`; this is set up by whoever
  runs the server, not from the admin portal).
- Full text: the **Privacy Policy** page.

---

## 9. Troubleshooting

| Problem | Likely cause / fix |
|---|---|
| "Registration is currently closed." | An admin closed sign-ups. |
| Email rejected at sign-up | Domain not allowed (the message lists allowed ones), or already registered. |
| LRN rejected | Must be exactly 12 digits, nothing else. |
| Sent to *Verify email* / *Pending approval* / *Account declined* | See [2.2](#22-before-your-first-sign-in). |
| Can't sign in | Wrong password (use **Forgot password**), or the account is suspended/banned — use **Contact**. |
| "The server is busy right now" | Many people at once. Wait a moment and try again. |
| "Too many requests" | You tried too often; wait a few minutes. |
| A class isn't in Browse Classes | Full, unpublished, no upcoming session, outside your grade, tutor suspended, or you're already in it (check **My Classes**). |
| Enroll says "Schedule conflict" | A session overlaps one of your other classes. |
| Auto Match / class requests unavailable | An admin turned matching off. |
| Pre-test closed | The post-test has been posted or the session is done. |
| Post-test not open | The tutor hasn't posted it yet. |
| Test submitted by itself | Its time limit ran out; your answers were graded. |
| Certificate PDF "not ready" | It's still being generated; try again shortly. |
| No **Report** button | You need an enrollment link to that tutor, class or learner. |
| Tutor: can't pick a target grade | You can only target your grade or lower. |
| Tutor: class won't save | Add a location or meeting link; fix any past or overlapping session the form names. |
| Tutor: can't accept a request | You aren't certified in its topics. |
| Tutor: can't edit a class | It's suspended or banned — file an appeal. |
| Can't delete account | You have issued certificates. |
| Forgot-password code rejected | It is 8 digits, expires after 15 minutes and allows 5 tries; use **Resend code** for a new one. |
| Grade level won't change | Grade changes need admin approval — see **Profile → Grade level**. |
| Chat assistant missing | An admin turned it off (admins never see it). |

---

## 10. Glossary

**Anonymous ID** — `STU-XXXX` / `TUT-XXXX` identity used between students.
**LRN** — 12-digit DepEd Learner Reference Number.
**Class code** — `C-XXXX`. **Certificate ID** — `KTW-…`.
**Verified topic** — one the tutor is certified to teach.
**Directed request** — a class request only one chosen tutor can see.
**Published / Draft** — whether learners can see a class.
**Finish class** — the tutor action that completes a class and issues certificates.
**Suspended** — blocked for now (may lift by itself). **Banned** — blocked until an admin reinstates.
**Declined** — a registration an admin rejected.
**Pre/post gain** — your post-test score minus your pre-test score for the same session.
**Super admin** — an admin who can also see the audit log and manage admin accounts.
