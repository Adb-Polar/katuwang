# Literature Map — Katuwang

A Creswell-style literature map of the thesis's **Chapter II (Review of Related
Literature, §2.1–2.2)** in `docs/thesis/thesis.md`. It groups every cited
study into the five themes the chapter uses, shows the finding each group
supports, and traces how they lead to the research gap (§2.2) and to the study.

- Diagram: [`literature-map.png`](literature-map.png) · [`literature-map.svg`](literature-map.svg)
- Source: [`literature-map.mmd`](literature-map.mmd) (Mermaid). Edit it and re-render it with any Mermaid renderer (e.g. `mmdc -i literature-map.mmd -o literature-map.svg`).

![Katuwang literature map](literature-map.png)

---

## How to read it

Read the map from top to bottom: **topic → five themes → findings → studies → gap → this study.**
Dotted arrows mark the studies the thesis itself uses in §2.2 to argue the gap.

| Theme | Role in the argument | Question it answers |
|---|---|---|
| §2.1.1 Academic skill gaps | The problem | Is there a real, lasting gap in reading and math? |
| §2.1.2 Out-of-field teaching | A root cause | Why doesn't regular classroom teaching close it? |
| §2.1.3 Peer tutoring | The remedy | Does peer tutoring work, and for whom? |
| §2.1.4 Technology-mediated management | The delivery | Why put the tutoring program on a web platform? |
| §2.1.5 Data privacy | The safeguard | How should a platform for minors handle their data? |

---

## Studies by theme

The **Informs in Katuwang** column links each group to the feature it justifies in
the current build (branch `docs/erd-dfd-per-modules`, changes-2026.md up to Part 121; see
`feature-checklist.md` and `docs/manual/USER-MANUAL.md`).

### 1. Academic skill gaps (§2.1.1)

| Finding | Studies | Scope | Informs in Katuwang |
|---|---|---|---|
| Gaps are cumulative: lower performers fall further behind; income-linked | Scammacca et al. (2020) | Foreign | Grades 7–12 focus, free access, no payments |
| COVID-19 closures widened math gaps | Sooknanan & Seemungal (2023) | Foreign | Remediation-oriented classes |
| Filipino foundational skills declined 2003–2019, before the pandemic | Igarashi & Suryadarma (2023) | Local | DepEd-aligned catalogue: 47 subjects, 155 topics (MATATAG Gr 7–10, SHS Gr 11–12) |
| Only 1 in 5 met math proficiency; peer tutoring beat lectures | Baiño (2025) | Local | Peer tutoring as the core model |
| Differentiated instruction closed gaps in one term, but depends on teacher capacity | Aguhayon et al. (2023) | Local | Student-led supplement to class |

### 2. Out-of-field teaching (§2.1.2)

| Finding | Studies | Scope | Informs in Katuwang |
|---|---|---|---|
| Out-of-field assignment weakens instruction and outcomes; stresses teachers | Luft et al. (2020); Hobbs & Porsch (2021); Int'l J. of Instruction (2026) | Foreign / Local | Outside-class academic support |
| Lower teacher confidence leads to shallow coverage | Bocar et al. (2023) | Local | Topic-level classes and sessions; tutors certified per topic |
| Peer-collaborative and digital remedies work (blended PD, SLAC) | Goos et al. (2020); Bajar et al. (2021) | Foreign / Local | Peer-to-peer, platform-coordinated model |

### 3. Peer tutoring and its effectiveness (§2.1.3)

| Finding | Studies | Scope | Informs in Katuwang |
|---|---|---|---|
| Large effect on STEM achievement (ES 1.23), same- or cross-age, in person or online | Hidayat & Saad (2025) | Foreign | Same- and cross-age tutoring: a tutor teaches their own grade or below (grade rule) |
| Gains hold at secondary level, not just primary | Alegre et al. (2019) | Foreign | Secondary-school scope |
| Raises achievement and psychological empowerment | Al Yahyaei et al. (2024) | Foreign | My Progress view, certificates of completion |
| Improves Filipino Grade 10 math performance and attitudes | Lagmay & Bacena (2025) | Local | Math as a core subject |
| Structured peer instruction lifted English to near-mastery | Atamosa & Dioso (2024) | Local | Structured classes and sessions |
| Pre-test 18.31 → post-test 29.62 (ParadeigMath) | Añonuevo (2024) | Local | Session pre/post-tests with gain reporting, downloadable progress report |
| Buddy system improved Grade 5 reading comprehension | IJASE (2022) | Local | Reading/English topics |
| Peer tutoring as socio-emotional connection (Tulong-Dunong) | Adan (2022) | Local | Volunteer, community model |
| Buddy systems benefit both tutor and tutee | Hartenstein (2024) | Foreign | Two-way tutor role |
| Near-peer mentoring builds resilience | Paw (2025) | Foreign | Volunteer, community model |
| Peer-learning platform with scheduling, user management and ML recommendations | Anantha (2022) | Foreign | Auto Match ranking, personalised Browse order, chatbot class recommendations (rule-based, no ML) |

### 4. Technology-mediated management (§2.1.4)

| Finding | Studies | Scope | Informs in Katuwang |
|---|---|---|---|
| A web app replaced manual peer-tutoring coordination (university setting) | Shan (2024) | Foreign | Centralized classes, sessions, rosters |
| Paperless systems raise organizational efficiency | Kayanja et al. (2025) | Foreign | Paperless scheduling and records; emailed PDF certificates; PDF/CSV reports |
| Tech-assisted tutoring scales and tracks progress with dashboards | Garet & Zeiser (2023) | Foreign | Admin analytics dashboard (per-chart filters), tutor class reports, pre/post progress charts |
| Engagement depends on collaborative features and usability | Libastari & Ziqri (2026); Cha et al. (2025) | Foreign | Chatbot, help center, notifications, toasts, dark mode, schedule-clash warnings |

### 5. Data privacy in EdTech (§2.1.5)

| Finding | Studies | Scope | Informs in Katuwang |
|---|---|---|---|
| Legal duty to protect personal data | RA 10173 — Data Privacy Act (2012) | Local | Double-blind anonymity, consent, self-service account deletion |
| Low privacy literacy calls for consent and clear notices | Anicete & Ambat (2024) | Local | Consent checkbox, Privacy Policy page, verified recovery email |
| Collect only what the function needs | Garcia et al. (2025) | Local | Peers see anonymous ID, grade and section only (plus a tutor's teaching record); photo location data stripped |
| Privacy by Design, built into the code | Veloso & Martinez (2026) | Local | Role-based access control, super-admin-only audit log, rate limiting |

---

## The gap (§2.2) and the study

1. **Most work documents the problem** (Scammacca et al.; Sooknanan & Seemungal)
   but offers no local, scalable way to act on it.
2. **Traditional peer programs** (Tulong-Dunong) build connection but lack a
   central digital system to coordinate volunteers.
3. **Web-based coordination is proven only in well-resourced universities**
   (Shan, 2024). The efficiency gains (Kayanja et al.; Garet & Zeiser) haven't
   been applied to Philippine public schools with out-of-field teaching.
4. **Collaboration and usability gaps remain** in existing platforms
   (Libastari & Ziqri; Cha et al.).

**Katuwang** fills the gap with a free, volunteer-based (*bayanihan*) web platform
for Grades 7–12 at a resettlement-community public school. It combines weighted
matching, an intent-based chatbot, pre/post-tests, certificates of completion,
analytics and reports, and privacy-first design, in line with RA 12028 (ARAL
Program Act).

> **Note:** §2.2 still names an "instructor/teacher moderator" role. That role was
> dropped; the app ships with three roles (see `decisions.md`).

---

## Citation issues found while mapping

These are inconsistencies in the thesis's own Chapter II. They're listed so they
can be fixed in the paper; the map uses the reference-list form.

| Where | Issue |
|---|---|
| §2.1.2 summary | Cites "Bajar et al. (2023)"; the body and reference list say **2021**. |
| §2.1.3 summary | "Al Yahyaei et al. (2020). (2024)" — stray year; reference list says **2024**. Also "Alegre et al. and Hidayat and Saad (2025)" is missing Alegre's year (**2019**). |
| §2.1.3 body | Alegre et al. (2019) is described as a quasi-experiment with 89 students, but the reference is titled *"Literature review, effect sizes, moderators…"* — check which paper is meant. |
| §2.1.3 | "Lagmay and Bacena (2025)" in text; the reference list says **Lagmay, S. B., et al. (2025)**. |
| §2.1.4 | "Shan and Xinyi (2024)" in text; the reference list has a single author, **Shan, X. (2024)**. |
| §2.1.5 | **Anicete & Ambat (2024)** is described as surveying parents and students, but its title is about *IT students'* privacy attitudes. |
| §2.1.5 | **Garcia et al. (2025)** is cited for data minimization, but its title is about *ethical concerns in AI-driven education*. |
| §2.1.5 | **Veloso & Martinez (2026)** is cited for school cybersecurity, but its title is about *IoT in Philippine digital governance*. |
| §2.1.5 summary | "Garcia et al. and Anicete and Ambat (2024). (2025)" — the years are swapped and split. |
| §2.1.2 | International Journal of Instruction (2026) is cited without authors. |
