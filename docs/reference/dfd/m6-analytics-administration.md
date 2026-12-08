# DFD — Module 6: Produce Analytics & Administer Platform

Read-only reporting plus the platform switches. The admin dashboard draws one chart per request
(`GET /api/admin/reports`); learners, tutors and admins download date-ranged PDF/CSV reports
(`GET /api/learner/report`, `GET /api/tutor/report`, `GET /api/admin/report`), all rendered by the same
report renderer in `src/lib/reports/`; the super admin pages through the moderation audit log
(`GET /api/admin/audit-log`); admins read and change platform settings (`GET`/`PATCH /api/admin/settings`).
Apart from settings, nothing here writes. The audit entries read here are written by modules 1, 2, 3, 4 and 7.
Notation, externals and stores: [README.md](README.md).

## Level 2 — 6.0 Produce Analytics & Administer Platform

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P6_1("6.1<br/>Compute Dashboard Analytics"):::proc
    P6_2("6.2<br/>Build Learner Progress Report"):::proc
    P6_3("6.3<br/>Build Tutor Reports"):::proc
    P6_4("6.4<br/>Build Admin Reports"):::proc
    P6_5("6.5<br/>Render Report File"):::proc
    P6_6("6.6<br/>View Audit Log"):::proc
    P6_7("6.7<br/>Manage Platform Settings"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D9[("D9 Completion Certificates")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D21[("D21 Audit Log")]:::store
    D22[("D22 Platform Settings")]:::store

    %% 6.1 dashboard charts
    E4 -->|"chart id, period,<br/>role / grade / subject"| P6_1
    P6_1 -->|"chart rows, enrollment<br/>trend, subject options"| E4
    D1 -->|"user counts, grade levels"| P6_1
    D6 -->|"class counts, subjects"| P6_1
    D8 -->|"enrollment dates"| P6_1
    D16 -->|"certification counts"| P6_1

    %% 6.2 learner report
    E2 -->|"date range, format, class"| P6_2
    P6_2 -->|"query error,<br/>class not found"| E2
    D1 -->|"own anonymousId, grade"| P6_2
    D8 -->|"own enrollments"| P6_2
    D6 -->|"class code, subject, status"| P6_2
    D7 -->|"sessions in range"| P6_2
    D18 -->|"published tests"| P6_2
    D19 -->|"own pre/post scores"| P6_2
    D9 -->|"own certificates"| P6_2
    P6_2 -->|"report model, format"| P6_5

    %% 6.3 tutor reports
    E3 -->|"scope, class, date range, format"| P6_3
    P6_3 -->|"access error"| E3
    D1 -->|"tutor profile,<br/>learner anonymousIds"| P6_3
    D6 -->|"owned classes"| P6_3
    D7 -->|"sessions in range"| P6_3
    D8 -->|"rosters"| P6_3
    D18 -->|"session tests"| P6_3
    D19 -->|"submitted scores"| P6_3
    D15 -->|"quiz attempts"| P6_3
    D16 -->|"certified topics"| P6_3
    P6_3 -->|"report model, format"| P6_5

    %% 6.4 admin reports
    E4 -->|"report scope, date range, format"| P6_4
    P6_4 -->|"scope error"| E4
    D1 -->|"users, names"| P6_4
    D6 -->|"classes"| P6_4
    D7 -->|"sessions"| P6_4
    D8 -->|"enrollments"| P6_4
    D16 -->|"certification requests"| P6_4
    D18 -->|"session tests"| P6_4
    D19 -->|"submitted attempts"| P6_4
    D21 -->|"audit entries in range"| P6_4
    P6_4 -->|"report model, format"| P6_5

    %% 6.5 renderer
    P6_5 -->|"learner report PDF/CSV"| E2
    P6_5 -->|"tutor report PDF/CSV"| E3
    P6_5 -->|"admin report PDF/CSV"| E4

    %% 6.6 audit log
    E4 -->|"action, target, search,<br/>sort, page"| P6_6
    P6_6 -->|"audit page, facets"| E4
    D21 -->|"audit entries"| P6_6
    D1 -->|"acting admin names"| P6_6

    %% 6.7 settings
    E4 -->|"setting key and value"| P6_7
    P6_7 -->|"settings list, saved value"| E4
    D22 -->|"stored settings"| P6_7
    P6_7 -->|"changed setting"| D22
```

| Process | What it does | Routes (METHOD path) |
|---|---|---|
| 6.1 Compute Dashboard Analytics | Validates one chart request, keeps only the filters that chart takes, and returns either a groupBy breakdown (users by role/grade/status, classes by subject/status, certifications by status) or the enrollment cards and zero-filled trend (daily up to 92 days, else monthly), plus the subject picker list. | `GET /api/admin/reports` |
| 6.2 Build Learner Progress Report | Builds the learner's own report: pre/post scores per published session test, class counts, certificates issued in the range. No tutor identity, no class averages. | `GET /api/learner/report` |
| 6.3 Build Tutor Reports | `scope=class`: one owned class (sessions, test stats, roster by anonymousId). `scope=summary` (default): all the tutor's classes, qualifying quiz attempts in the range, certified topics. | `GET /api/tutor/report` |
| 6.4 Build Admin Reports | `scope=overview` (counts and breakdowns) or a row export of users, classes, enrollments, session tests, certifications or the audit log, capped at 5,000 rows. The audit-log scope is super-admin only. | `GET /api/admin/report` |
| 6.5 Render Report File | Turns the report model into a PDF (pdf-lib) or CSV and returns it as a private, non-cached attachment. | (shared by the three report routes) |
| 6.6 View Audit Log | Filters, searches, sorts and pages the moderation log and returns the action/target facets. Super admin only. | `GET /api/admin/audit-log` |
| 6.7 Manage Platform Settings | Lists every setting (with defaults for missing rows) and upserts one changed setting. | `GET /api/admin/settings`, `PATCH /api/admin/settings` |

## Level 3 — 6.1 Compute Dashboard Analytics

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P6_1_1("6.1.1<br/>Validate Chart Query"):::proc
    P6_1_2("6.1.2<br/>Count Breakdown Rows"):::proc
    P6_1_3("6.1.3<br/>Summarise Enrollment Trend"):::proc
    P6_1_4("6.1.4<br/>List Subject Options"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D8[("D8 Enrollments")]:::store
    D16[("D16 Topic Certifications")]:::store

    E4 -->|"chart id, period,<br/>role / grade / subject"| P6_1_1
    P6_1_1 -->|"invalid filter error"| E4
    P6_1_1 -->|"breakdown chart,<br/>applicable filters, range"| P6_1_2
    P6_1_1 -->|"enrollment chart,<br/>filters, trend window"| P6_1_3
    P6_1_1 -->|"chart takes subject"| P6_1_4

    D1 -->|"users by role,<br/>grade, status"| P6_1_2
    D6 -->|"classes by subject, status"| P6_1_2
    D16 -->|"certifications by status,<br/>tutor grade"| P6_1_2
    P6_1_2 -->|"breakdown rows"| E4

    D8 -->|"enrolled and<br/>withdrawn dates"| P6_1_3
    D6 -->|"class subject filter"| P6_1_3
    D1 -->|"learner grade filter"| P6_1_3
    P6_1_3 -->|"totals, trend buckets"| E4

    D6 -->|"distinct subjects"| P6_1_4
    P6_1_4 -->|"subject options"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.1.1 Validate Chart Query | Parses `chart, from, to, role, gradeLevel, subject` with Zod (real dates, both ends or none), drops filters the chart does not take, and sets the trend window (the range, or the last 30 days). | `src/app/api/admin/reports/route.ts:GET`, `applicableFilters`; `src/lib/validations/analytics.ts:adminAnalyticsQuerySchema`; `src/lib/analyticsCharts.ts:chartTakes` |
| 6.1.2 Count Breakdown Rows | One `groupBy` on `User`, `TutorClass` or `TopicCertification` filtered by period (createdAt / requestedAt), role, grade and subject. | `src/app/api/admin/reports/route.ts:breakdownRows` |
| 6.1.3 Summarise Enrollment Trend | Counts total and current enrollments, then buckets enrollment dates per school day or month, zero-filled. | `src/app/api/admin/reports/route.ts:enrollmentSummary`, `bucketEnrollments` |
| 6.1.4 List Subject Options | Distinct class subjects, unfiltered, so the picker always offers every choice. | `src/app/api/admin/reports/route.ts:GET` (`tutorClass.findMany distinct`) |

## Level 3 — 6.2 Build Learner Progress Report

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext

    P6_2_1("6.2.1<br/>Validate Report Query"):::proc
    P6_2_2("6.2.2<br/>Collect Session Test Scores"):::proc
    P6_2_3("6.2.3<br/>Load Profile & Certificates"):::proc
    P6_2_4("6.2.4<br/>Assemble Learner Report"):::proc
    P6_5("6.5<br/>Render Report File"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D9[("D9 Completion Certificates")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store

    E2 -->|"date range, format, class"| P6_2_1
    P6_2_1 -->|"invalid range or format"| E2
    P6_2_1 -->|"learner id, range, class"| P6_2_2
    P6_2_1 -->|"learner id, range, class"| P6_2_3

    D8 -->|"own enrollments"| P6_2_2
    D6 -->|"class code, subject, status"| P6_2_2
    D7 -->|"sessions in range"| P6_2_2
    D18 -->|"non-draft tests"| P6_2_2
    D19 -->|"own submitted attempts"| P6_2_2
    P6_2_2 -->|"score series, enrollments"| P6_2_4

    D1 -->|"anonymousId, grade, section"| P6_2_3
    D9 -->|"certificates issued in range"| P6_2_3
    P6_2_3 -->|"profile, certificates"| P6_2_4

    P6_2_4 -->|"class not found"| E2
    P6_2_4 -->|"report model, format"| P6_5
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.2.1 Validate Report Query | `format` pdf/csv, optional `from`/`to` (default the 90 days ending today, at most 366 days), optional `classId`. | `src/lib/reports/query.ts:parseReportQuery`; `src/lib/reports/range.ts:resolveReportRange` |
| 6.2.2 Collect Session Test Scores | Walks the learner's enrollments → class → sessions in range → test → only this learner's attempts; keeps published tests and pairs PRE/POST into a gain. | `src/lib/progress/learner.ts:getLearnerProgress` |
| 6.2.3 Load Profile & Certificates | Reads the learner's own anonymousId, grade and section, and certificates issued in the range (no tutor name selected). | `src/lib/reports/learner.ts:buildLearnerReport` |
| 6.2.4 Assemble Learner Report | Builds summary tiles and the score and certificate tables; returns 404 if a `classId` was given that the learner never joined. | `src/lib/reports/learner.ts:buildLearnerReport`; `src/app/api/learner/report/route.ts:handleGet` |

## Level 3 — 6.3 Build Tutor Reports

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E3["E3 Student Tutor"]:::ext

    P6_3_1("6.3.1<br/>Validate Report Query"):::proc
    P6_3_2("6.3.2<br/>Verify Class Ownership"):::proc
    P6_3_3("6.3.3<br/>Build Class Report"):::proc
    P6_3_4("6.3.4<br/>Build Tutoring Summary"):::proc
    P6_5("6.5<br/>Render Report File"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store

    E3 -->|"scope, class, date range, format"| P6_3_1
    P6_3_1 -->|"invalid scope, range<br/>or missing class"| E3
    P6_3_1 -->|"class id, range"| P6_3_2
    P6_3_1 -->|"tutor id, range"| P6_3_4

    D1 -->|"tutor profile id"| P6_3_2
    D6 -->|"class owner, status"| P6_3_2
    P6_3_2 -->|"not found, forbidden,<br/>under moderation"| E3
    P6_3_2 -->|"owned class id, range"| P6_3_3

    D6 -->|"class details"| P6_3_3
    D7 -->|"sessions in range"| P6_3_3
    D18 -->|"test status"| P6_3_3
    D19 -->|"submitted scores"| P6_3_3
    D8 -->|"roster dates"| P6_3_3
    D1 -->|"learner anonymousIds"| P6_3_3
    P6_3_3 -->|"class report model"| P6_5

    D1 -->|"tutor profile, anonymousId"| P6_3_4
    D6 -->|"tutor's classes"| P6_3_4
    D8 -->|"learners reached"| P6_3_4
    D7 -->|"sessions in range"| P6_3_4
    D18 -->|"test status"| P6_3_4
    D19 -->|"submitted scores"| P6_3_4
    D15 -->|"graded quiz attempts"| P6_3_4
    D16 -->|"certified topics"| P6_3_4
    P6_3_4 -->|"profile not found"| E3
    P6_3_4 -->|"summary report model"| P6_5
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.3.1 Validate Report Query | Parses format/range/classId/scope; scope must be `summary` or `class`, and `class` needs a `classId`. | `src/app/api/tutor/report/route.ts:handleGet`; `src/lib/reports/query.ts:parseReportQuery`; `src/lib/validations/reports.ts:TUTOR_REPORT_SCOPES` |
| 6.3.2 Verify Class Ownership | The class must belong to the caller's tutor profile and must not be suspended or banned. | `src/lib/sessionTestAccess.ts:loadOwnedClass` |
| 6.3.3 Build Class Report | Sessions in range with per-session pre/post counts, averages and gain (published tests only); roster with per-learner averages. Learners appear by anonymousId only. | `src/lib/reports/tutor.ts:buildTutorClassReport`, `scoreSession` |
| 6.3.4 Build Tutoring Summary | All the tutor's classes (active learners, sessions in range, average gain), qualifying quiz attempts submitted in range, and certified topics. | `src/lib/reports/tutor.ts:buildTutorSummaryReport` |

## Level 3 — 6.4 Build Admin Reports

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P6_4_1("6.4.1<br/>Validate Scope & Access"):::proc
    P6_4_2("6.4.2<br/>Build Platform Overview"):::proc
    P6_4_3("6.4.3<br/>Export Record Tables"):::proc
    P6_4_4("6.4.4<br/>Export Audit Entries"):::proc
    P6_5("6.5<br/>Render Report File"):::proc

    D1[("D1 Users")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D8[("D8 Enrollments")]:::store
    D16[("D16 Topic Certifications")]:::store
    D18[("D18 Session Tests")]:::store
    D19[("D19 Session Test Attempts")]:::store
    D21[("D21 Audit Log")]:::store

    E4 -->|"report scope, date range, format"| P6_4_1
    P6_4_1 -->|"invalid scope or range,<br/>super admin required"| E4
    P6_4_1 -->|"overview, range"| P6_4_2
    P6_4_1 -->|"export scope, range"| P6_4_3
    P6_4_1 -->|"audit-log scope, range"| P6_4_4

    D1 -->|"users by role, grade, status"| P6_4_2
    D6 -->|"classes by subject, status"| P6_4_2
    D7 -->|"sessions by status"| P6_4_2
    D8 -->|"enrollments, withdrawals"| P6_4_2
    D16 -->|"certifications by status"| P6_4_2
    D19 -->|"submitted pre/post scores"| P6_4_2
    P6_4_2 -->|"overview model"| P6_5

    D1 -->|"users, tutor and<br/>learner names"| P6_4_3
    D6 -->|"classes"| P6_4_3
    D7 -->|"session dates, topics"| P6_4_3
    D8 -->|"enrollments"| P6_4_3
    D16 -->|"certification requests"| P6_4_3
    D18 -->|"session tests"| P6_4_3
    D19 -->|"submitted attempts"| P6_4_3
    P6_4_3 -->|"export model"| P6_5

    D21 -->|"audit entries in range"| P6_4_4
    D1 -->|"acting admin names"| P6_4_4
    P6_4_4 -->|"audit export model"| P6_5
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.4.1 Validate Scope & Access | Parses format/range; scope defaults to `overview` and must be in `ADMIN_REPORT_SCOPES`; `audit-log` returns 403 unless the caller is a super admin. Runs in the `report` request-queue lane. | `src/app/api/admin/report/route.ts:handleGet`; `src/lib/validations/reports.ts` |
| 6.4.2 Build Platform Overview | All-time user and class totals; period counts of new users, classes, enrollments, withdrawals, sessions by status, certification requests by status; average pre→post gain from submitted attempts. | `src/lib/reports/admin.ts:overview` |
| 6.4.3 Export Record Tables | One table per scope (`users`, `classes`, `enrollments`, `session-tests`, `certifications`), at most 5,000 rows with a note when capped. Includes real names and emails (admin-only). | `src/lib/reports/admin.ts:users`, `classes`, `enrollments`, `sessionTests`, `certifications` |
| 6.4.4 Export Audit Entries | Moderation actions in the range with the acting admin's name. | `src/lib/reports/admin.ts:auditLog` |

## Level 3 — 6.5 Render Report File

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P6_2("6.2<br/>Build Learner Progress Report"):::proc
    P6_3("6.3<br/>Build Tutor Reports"):::proc
    P6_4("6.4<br/>Build Admin Reports"):::proc

    P6_5_1("6.5.1<br/>Render PDF"):::proc
    P6_5_2("6.5.2<br/>Render CSV"):::proc
    P6_5_3("6.5.3<br/>Send Report Attachment"):::proc

    P6_2 -->|"report model, pdf"| P6_5_1
    P6_3 -->|"report model, pdf"| P6_5_1
    P6_4 -->|"report model, pdf"| P6_5_1
    P6_2 -->|"report model, csv"| P6_5_2
    P6_3 -->|"report model, csv"| P6_5_2
    P6_4 -->|"report model, csv"| P6_5_2

    P6_5_1 -->|"PDF bytes"| P6_5_3
    P6_5_2 -->|"CSV text"| P6_5_3

    P6_5_3 -->|"learner report PDF/CSV"| E2
    P6_5_3 -->|"tutor report PDF/CSV"| E3
    P6_5_3 -->|"admin report PDF/CSV"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.5.1 Render PDF | A4 PDF with the bundled DejaVu fonts and logo: header, meta, summary tiles, paginated tables, footer. | `src/lib/reports/pdf.ts:renderReportPdf`; `src/lib/pdf/assets.ts:loadPdfAssets` |
| 6.5.2 Render CSV | One flat CSV (`Section, Item, Value` + every section's columns); text cells that start like a formula get a `'` prefix (CSV-injection guard). | `src/lib/reports/csv.ts:renderReportCsv` |
| 6.5.3 Send Report Attachment | Builds `<base>_<from>_to_<to>.<format>` and returns it with `Content-Disposition: attachment`, `Cache-Control: private, no-store`, `nosniff`. | `src/lib/reports/respond.ts:reportResponse`, `reportFilename` |

## Level 3 — 6.6 View Audit Log

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P6_6_1("6.6.1<br/>Parse Log Filters"):::proc
    P6_6_2("6.6.2<br/>Fetch Audit Page"):::proc
    P6_6_3("6.6.3<br/>Build Filter Facets"):::proc

    D1[("D1 Users")]:::store
    D21[("D21 Audit Log")]:::store

    E4 -->|"action, target, search,<br/>sort, page"| P6_6_1
    P6_6_1 -->|"where clause, order,<br/>page window"| P6_6_2

    D21 -->|"matching entries, total"| P6_6_2
    D1 -->|"admin anonymousId, name"| P6_6_2
    P6_6_2 -->|"audit page, total"| E4

    D21 -->|"distinct actions,<br/>target types"| P6_6_3
    P6_6_3 -->|"facet lists"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.6.1 Parse Log Filters | Exact `action` / `targetType`, free-text `q` (reason, target id, admin anonymousId), sort limited to `createdAt`/`action`/`targetType`, page size 1–200. | `src/app/api/admin/audit-log/route.ts:GET` |
| 6.6.2 Fetch Audit Page | `findMany` + `count` with the acting admin joined from `User`. | `src/app/api/admin/audit-log/route.ts:GET` |
| 6.6.3 Build Filter Facets | `groupBy` on action and on targetType, sorted, for the filter dropdowns. | `src/app/api/admin/audit-log/route.ts:GET` |

## Level 3 — 6.7 Manage Platform Settings

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P6_7_1("6.7.1<br/>Read Current Settings"):::proc
    P6_7_2("6.7.2<br/>Validate Setting Change"):::proc
    P6_7_3("6.7.3<br/>Save Setting"):::proc

    D22[("D22 Platform Settings")]:::store

    E4 -->|"settings request"| P6_7_1
    D22 -->|"stored settings"| P6_7_1
    P6_7_1 -->|"flags, picture rule,<br/>email domains"| E4

    E4 -->|"setting key and value"| P6_7_2
    P6_7_2 -->|"invalid key or value"| E4
    P6_7_2 -->|"valid key, value"| P6_7_3
    P6_7_3 -->|"upserted setting"| D22
    P6_7_3 -->|"saved value"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 6.7.1 Read Current Settings | The nine boolean flags (default when no row), the profile-picture requirement, and the allowed email domains as a comma list. | `src/app/api/admin/settings/route.ts:GET`; `src/lib/settings.ts:getSetting`, `getProfilePictureRequirement`, `getAllowedEmailDomains` |
| 6.7.2 Validate Setting Change | Picks the schema by key: picture requirement (`OPTIONAL`/`TUTORS_ONLY`/`ALL_USERS`), email-domain list, or one of the nine boolean keys. | `src/app/api/admin/settings/route.ts:PATCH`; `src/lib/validations/admin.ts:updatePlatformSettingSchema`, `updateProfilePictureRequirementSchema`, `updateAllowedEmailDomainsSchema` |
| 6.7.3 Save Setting | `platformSetting.upsert` by key, value stored as a string. | `src/app/api/admin/settings/route.ts:PATCH` |

## Notes

- **Read-only except settings.** No route in this module writes anything but `PlatformSetting`. In particular, settings changes are **not** written to the audit log (`admin/settings` never calls an audit helper), and nothing here sends notifications or email.
- **Assessment tuning keys live in D22 too** (`assessmentQuestionCount`, etc.), but they are changed by `admin/assessment-config` in module 4, not here. 6.7 only touches the nine flags, `profilePictureRequirement` and `allowedEmailDomains`.
- **Privacy.** Learner and tutor reports select only `anonymousId` for peers: the learner report omits tutor identity and class averages (`src/lib/progress/learner.ts`, `src/lib/reports/learner.ts`); the tutor class report lists learners by anonymousId only (`src/lib/reports/tutor.ts`). Admin exports deliberately include real names and emails (`src/lib/reports/admin.ts:buildAdminReport`).
- **Super-admin gating.** `GET /api/admin/audit-log` uses `requireSuperAdminSession`; `GET /api/admin/report?scope=audit-log` returns 403 for a plain admin. Other routes accept any admin role. The session check itself is drawn in 1.2.
- **Load control.** The three report routes are wrapped in `withQueue("report", …)` (`src/lib/requestQueue.ts`), a bounded in-process concurrency queue that answers 503 when full. It is not the D24 rate-limit store.
- **Date handling.** Report ranges are Philippine-time dates (UTC+08:00), defaulting to the 90 days ending today and capped at 366 days (`src/lib/reports/range.ts`). Dashboard charts take `from`/`to` or none (all-time counts with a 30-day trend).
- **Display formatting** of audit reasons (`src/lib/auditLogDisplay.ts:formatAuditReason`) runs in the client table (`src/components/admin/AuditLogTable.tsx`), not in the API, so it is not a process here.
- **Not read:** D10 Class Appeals, D11 Abuse Reports and D12 Topic Requests are not read by any report or chart in this module.
