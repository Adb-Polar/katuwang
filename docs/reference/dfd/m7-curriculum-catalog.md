# DFD — Module 7: Maintain Curriculum Catalog

Process 7.0 owns the subject/topic taxonomy (`Subject`, `Topic`) that the rest of the platform uses for dropdowns and validation. It serves the active catalog to any signed-in user. It lets admins create, edit, reorder, deactivate and delete subjects and topics. Classes, sessions, requests, questions, attempts and certifications store the topic as a plain string, not a foreign key, so a topic rename has to be copied into each of those stores. The module also lets a super admin move tutors' certifications off retired topics, with a gzipped backup written first. Routes: `GET /api/subjects`, `GET|POST /api/admin/subjects`, `PATCH|DELETE /api/admin/subjects/[id]`, `POST /api/admin/subjects/[id]/topics`, `PATCH|DELETE /api/admin/topics/[id]`, `POST /api/admin/certifications/migrate-catalog`.

## Level 2 — 7.0 Maintain Curriculum Catalog

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P7_1("7.1<br/>Serve Catalog"):::proc
    P7_2("7.2<br/>Manage Subjects"):::proc
    P7_3("7.3<br/>Manage Topics"):::proc
    P7_4("7.4<br/>Migrate Certification Catalog"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D12[("D12 Topic Requests")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D17[("D17 Question Requests")]:::store
    D21[("D21 Audit Log")]:::store
    D23[("D23 Seed Rebuild Archive")]:::store

    E2 -->|"subject list request"| P7_1
    P7_1 -->|"active subjects and topics"| E2
    E3 -->|"subject list request"| P7_1
    P7_1 -->|"active subjects and topics"| E3
    E4 -->|"catalog request"| P7_1
    P7_1 -->|"full or active catalog"| E4
    D5 -->|"subjects and topics"| P7_1

    E4 -->|"subject create, edit, delete"| P7_2
    P7_2 -->|"saved subject or conflict"| E4
    D5 -->|"existing subjects"| P7_2
    P7_2 -->|"new, updated, deleted subject"| D5
    D6 -->|"classes using slug"| P7_2
    D12 -->|"requests using slug"| P7_2
    D14 -->|"questions using slug"| P7_2
    D15 -->|"attempts using slug"| P7_2
    D16 -->|"certifications using slug"| P7_2
    D17 -->|"question requests using slug"| P7_2
    P7_2 -->|"subject entries"| D21

    E4 -->|"topic create, edit, delete"| P7_3
    P7_3 -->|"saved topic, soft-delete flag"| E4
    D5 -->|"subject, sibling topics"| P7_3
    P7_3 -->|"new, renamed, removed topic"| D5
    D6 -->|"class topics in use"| P7_3
    P7_3 -->|"renamed class topics"| D6
    D7 -->|"session topics in use"| P7_3
    P7_3 -->|"renamed session topics"| D7
    D12 -->|"requested topics in use"| P7_3
    P7_3 -->|"renamed request topics"| D12
    D14 -->|"questions in use"| P7_3
    P7_3 -->|"renamed questions,<br/>review reset"| D14
    D15 -->|"attempts in use"| P7_3
    P7_3 -->|"renamed attempts,<br/>eligibility cleared"| D15
    D16 -->|"certifications in use"| P7_3
    P7_3 -->|"renamed certifications"| D16
    D17 -->|"question requests in use"| P7_3
    P7_3 -->|"renamed question requests"| D17
    P7_3 -->|"topic entries"| D21

    E4 -->|"operation id, reason,<br/>dry run or confirm"| P7_4
    P7_4 -->|"preview or<br/>migration summary"| E4
    D1 -->|"super admin record,<br/>tutor profile locks"| P7_4
    D5 -->|"active catalog"| P7_4
    D16 -->|"all certifications"| P7_4
    P7_4 -->|"replacement and<br/>removed certifications"| D16
    D23 -->|"earlier operation"| P7_4
    P7_4 -->|"pre-migration backup,<br/>summary"| D23
    P7_4 -->|"replacement entries"| D21
```

| Process | What it does | Routes (METHOD path) |
|---|---|---|
| 7.1 Serve Catalog | Returns active subjects and topics, with grades and curriculum notes, to any signed-in role for dropdowns. Gives admins the full taxonomy, inactive entries included. | `GET /api/subjects`, `GET /api/admin/subjects` |
| 7.2 Manage Subjects | Creates a subject (immutable UPPER_SNAKE slug). Edits name, grades, curriculum note, order or active flag. Deletes a subject only when no record in six stores uses its slug. | `POST /api/admin/subjects`, `PATCH /api/admin/subjects/[id]`, `DELETE /api/admin/subjects/[id]` |
| 7.3 Manage Topics | Adds a topic to a subject. Edits a topic; a rename is copied to every store that keeps the topic string. Deletes an unused topic, or deactivates it when something uses it. | `POST /api/admin/subjects/[id]/topics`, `PATCH /api/admin/topics/[id]`, `DELETE /api/admin/topics/[id]` |
| 7.4 Migrate Certification Catalog | Super admin only. Previews, then applies, the move of certifications on retired topics to their mapped current topics. Certifications with no mapping are archived. A gzipped backup goes to D23 first. | `POST /api/admin/certifications/migrate-catalog` |

## Level 3 — 7.1 Serve Catalog

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E2["E2 Student Learner"]:::ext
    E3["E3 Student Tutor"]:::ext
    E4["E4 Administrator"]:::ext

    P7_1_1("7.1.1<br/>Load Cached Catalog"):::proc
    P7_1_2("7.1.2<br/>Filter & Shape Active Catalog"):::proc
    P7_1_3("7.1.3<br/>List Full Taxonomy"):::proc

    D5[("D5 Curriculum Catalog")]:::store

    E2 -->|"subject list request"| P7_1_1
    E3 -->|"subject list request"| P7_1_1
    E4 -->|"subject list request"| P7_1_1
    D5 -->|"subjects with topics"| P7_1_1
    P7_1_1 -->|"cached catalog"| P7_1_2
    P7_1_2 -->|"active subjects and topics"| E2
    P7_1_2 -->|"active subjects and topics"| E3
    P7_1_2 -->|"active subjects and topics"| E4
    E4 -->|"taxonomy request"| P7_1_3
    D5 -->|"all subjects, topics,<br/>topic counts"| P7_1_3
    P7_1_3 -->|"full taxonomy"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 7.1.1 Load Cached Catalog | Reads every subject with its ordered topics into an in-process cache (60 s TTL, shared in-flight promise). A read error becomes `CatalogUnavailableError`, which the route turns into a catalog-failure response. | `src/lib/subjects.ts:loadAll`, `getSubjects`; `src/lib/catalogError.ts:catalogFailureResponse` |
| 7.1.2 Filter & Shape Active Catalog | Drops inactive subjects and topics, then returns slug, name, grades, curriculum, `topicGrades`, `topicDetails` and topic names. | `src/app/api/subjects/route.ts:GET` |
| 7.1.3 List Full Taxonomy | Admin-only. Reads straight from the database, skipping the cache, and includes inactive entries and `_count.topics`. Used by the admin subjects page. | `src/app/api/admin/subjects/route.ts:GET` |

## Level 3 — 7.2 Manage Subjects

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P7_2_1("7.2.1<br/>Validate Subject Input"):::proc
    P7_2_2("7.2.2<br/>Create Subject"):::proc
    P7_2_3("7.2.3<br/>Update Subject"):::proc
    P7_2_4("7.2.4<br/>Count Subject Usage"):::proc
    P7_2_5("7.2.5<br/>Delete Unused Subject"):::proc

    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D12[("D12 Topic Requests")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D17[("D17 Question Requests")]:::store
    D21[("D21 Audit Log")]:::store

    E4 -->|"name, slug, grades,<br/>note, order, active"| P7_2_1
    D5 -->|"existing subject,<br/>name and slug clash"| P7_2_1
    P7_2_1 -->|"field errors, 404, 409"| E4
    P7_2_1 -->|"new subject data"| P7_2_2
    P7_2_1 -->|"subject changes"| P7_2_3
    D5 -->|"max order"| P7_2_2
    P7_2_2 -->|"new subject"| D5
    P7_2_2 -->|"SUBJECT_CREATED"| D21
    P7_2_2 -->|"created subject"| E4
    P7_2_3 -->|"updated subject"| D5
    P7_2_3 -->|"SUBJECT_UPDATED"| D21
    P7_2_3 -->|"updated subject"| E4

    E4 -->|"delete subject"| P7_2_4
    D5 -->|"subject slug"| P7_2_4
    D6 -->|"class count"| P7_2_4
    D12 -->|"request count"| P7_2_4
    D14 -->|"question count"| P7_2_4
    D15 -->|"attempt count"| P7_2_4
    D16 -->|"certification count"| P7_2_4
    D17 -->|"question request count"| P7_2_4
    P7_2_4 -->|"in use: deactivate instead"| E4
    P7_2_4 -->|"unused subject"| P7_2_5
    P7_2_5 -->|"deleted subject and topics"| D5
    P7_2_5 -->|"SUBJECT_DELETED"| D21
    P7_2_5 -->|"deleted message"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 7.2.1 Validate Subject Input | Zod-checks the input (name 2–191 characters, UPPER_SNAKE slug 2–40, 1–6 unique grades, note ≤ 2000). Returns 404 for a missing subject and 409 when the name or slug clashes. | `src/lib/validations/subject.ts:createSubjectSchema`, `updateSubjectSchema`; `src/app/api/admin/subjects/route.ts:POST`, `src/app/api/admin/subjects/[id]/route.ts:PATCH` |
| 7.2.2 Create Subject | Appends the subject at the end of the order with an admin curriculum note, and writes the audit entry in the same transaction. | `src/app/api/admin/subjects/route.ts:POST`; `src/lib/curriculum.ts:adminCurriculumNote` |
| 7.2.3 Update Subject | Changes name, grades, note, order or `active`. The slug is never editable. A change to grades or the note replaces the curriculum attribution. Writes an audit entry in the same transaction. | `src/app/api/admin/subjects/[id]/route.ts:PATCH` |
| 7.2.4 Count Subject Usage | Counts rows that store the slug in `TutorClass`, `TopicRequest`, `TopicCertification`, `AssessmentQuestion` (tutor-authored ones included), `AssessmentAttempt` and `QuestionRequest`. Any use returns 409 "Deactivate it instead of deleting." | `src/app/api/admin/subjects/[id]/route.ts:subjectUsageCount` |
| 7.2.5 Delete Unused Subject | Deletes the subject; its topics go with it through the FK cascade. Writes the audit entry in the same transaction. | `src/app/api/admin/subjects/[id]/route.ts:DELETE` |

## Level 3 — 7.3 Manage Topics

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P7_3_1("7.3.1<br/>Validate & Normalise Topic"):::proc
    P7_3_2("7.3.2<br/>Create Topic"):::proc
    P7_3_3("7.3.3<br/>Cascade Topic Rename"):::proc
    P7_3_4("7.3.4<br/>Update Topic"):::proc
    P7_3_5("7.3.5<br/>Count Topic Usage"):::proc
    P7_3_6("7.3.6<br/>Delete or Deactivate Topic"):::proc

    D5[("D5 Curriculum Catalog")]:::store
    D6[("D6 Classes")]:::store
    D7[("D7 Class Sessions")]:::store
    D12[("D12 Topic Requests")]:::store
    D14[("D14 Question Bank")]:::store
    D15[("D15 Qualifying Attempts")]:::store
    D16[("D16 Topic Certifications")]:::store
    D17[("D17 Question Requests")]:::store
    D21[("D21 Audit Log")]:::store

    E4 -->|"topic name, grades,<br/>note, order, active"| P7_3_1
    D5 -->|"subject, topic,<br/>same-name clash"| P7_3_1
    P7_3_1 -->|"field errors, 404, 409"| E4
    P7_3_1 -->|"new topic data"| P7_3_2
    D5 -->|"max topic order"| P7_3_2
    P7_3_2 -->|"new topic"| D5
    P7_3_2 -->|"TOPIC_CREATED"| D21
    P7_3_2 -->|"created topic"| E4

    P7_3_1 -->|"old and new name"| P7_3_3
    P7_3_3 -->|"renamed class topics"| D6
    P7_3_3 -->|"renamed session topics"| D7
    P7_3_3 -->|"renamed request topics"| D12
    P7_3_3 -->|"renamed questions,<br/>approval reset"| D14
    P7_3_3 -->|"renamed attempts,<br/>not cert-eligible"| D15
    P7_3_3 -->|"renamed certifications"| D16
    P7_3_3 -->|"renamed question requests"| D17
    P7_3_3 -->|"rename done"| P7_3_4
    P7_3_1 -->|"topic changes"| P7_3_4
    P7_3_4 -->|"updated topic"| D5
    P7_3_4 -->|"TOPIC_UPDATED"| D21
    P7_3_4 -->|"updated topic"| E4

    E4 -->|"delete topic"| P7_3_5
    D5 -->|"topic, subject slug"| P7_3_5
    D6 -->|"class topic count"| P7_3_5
    D7 -->|"session count"| P7_3_5
    D12 -->|"request topic count"| P7_3_5
    D14 -->|"question count"| P7_3_5
    D15 -->|"attempt count"| P7_3_5
    D16 -->|"certification count"| P7_3_5
    D17 -->|"question request count"| P7_3_5
    P7_3_5 -->|"usage count"| P7_3_6
    P7_3_6 -->|"deleted or inactive topic"| D5
    P7_3_6 -->|"TOPIC_DELETED"| D21
    P7_3_6 -->|"deleted or<br/>soft-deleted message"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 7.3.1 Validate & Normalise Topic | Zod-checks the input, then trims and collapses whitespace in the name. Returns 404 for a missing subject or topic and 409 when another topic in the subject already has that name. There is no merge: renaming onto an existing name is refused. | `src/lib/validations/subject.ts:createTopicSchema`, `updateTopicSchema`; `src/lib/normalizeTopic.ts:normalizeTopic` |
| 7.3.2 Create Topic | Appends the topic at the end of the subject's order with an admin curriculum note, and writes the audit entry in the same transaction. | `src/app/api/admin/subjects/[id]/topics/route.ts:POST` |
| 7.3.3 Cascade Topic Rename | In the update transaction, runs `updateMany` from the old name to the new one, scoped to the subject slug, on `ClassTopic`, `ClassSession`, `TopicRequestTopic`, `TopicCertification`, `AssessmentQuestion` and `QuestionRequest`. Also sets APPROVED questions back to UNREVIEWED and marks renamed `AssessmentAttempt` rows `certificationEligible: false`. | `src/app/api/admin/topics/[id]/route.ts:renameTopicEverywhere` |
| 7.3.4 Update Topic | Writes the name, grades, note, order or `active`. A rename or a grade or note change replaces the curriculum attribution. Writes the audit entry in the same transaction. | `src/app/api/admin/topics/[id]/route.ts:PATCH` |
| 7.3.5 Count Topic Usage | Counts rows holding the (slug, topic) pair in all seven topic-string tables. | `src/app/api/admin/topics/[id]/route.ts:topicUsageCount` |
| 7.3.6 Delete or Deactivate Topic | If the topic is in use, sets `active = false` (soft delete). Otherwise deletes the row. Writes the audit entry in the same transaction. | `src/app/api/admin/topics/[id]/route.ts:DELETE` |

## Level 3 — 7.4 Migrate Certification Catalog

```mermaid
flowchart LR
    classDef ext fill:#e8eefc,stroke:#1f3a8a,stroke-width:2px,color:#111
    classDef proc fill:#ffffff,stroke:#333,stroke-width:1.5px,color:#111
    classDef store fill:#fff8e1,stroke:#8a6d1f,color:#111

    E4["E4 Administrator"]:::ext

    P7_4_1("7.4.1<br/>Verify Super Admin & Operation"):::proc
    P7_4_2("7.4.2<br/>Plan Replacements"):::proc
    P7_4_3("7.4.3<br/>Back Up Outdated Certifications"):::proc
    P7_4_4("7.4.4<br/>Replace Certifications"):::proc
    P7_4_5("7.4.5<br/>Verify & Record Summary"):::proc

    D1[("D1 Users")]:::store
    D5[("D5 Curriculum Catalog")]:::store
    D16[("D16 Topic Certifications")]:::store
    D21[("D21 Audit Log")]:::store
    D23[("D23 Seed Rebuild Archive")]:::store

    E4 -->|"operation id, reason,<br/>dry run, fingerprint"| P7_4_1
    D1 -->|"active super admin"| P7_4_1
    D23 -->|"earlier operation"| P7_4_1
    P7_4_1 -->|"403, 400, or<br/>already-applied summary"| E4
    P7_4_1 -->|"new operation"| P7_4_2
    D5 -->|"active subjects and topics"| P7_4_2
    D16 -->|"all certifications"| P7_4_2
    P7_4_2 -->|"dry-run plan, fingerprint"| E4
    P7_4_2 -->|"confirmed plan"| P7_4_3
    D1 -->|"locked tutor profiles"| P7_4_3
    P7_4_3 -->|"gzipped backup, sha256"| D23
    P7_4_3 -->|"outdated rows, mappings"| P7_4_4
    P7_4_4 -->|"replacement rows,<br/>outdated rows deleted"| D16
    P7_4_4 -->|"CERTIFICATION_CATALOG_REPLACED"| D21
    P7_4_4 -->|"archive and create counts"| P7_4_5
    D16 -->|"remaining certifications"| P7_4_5
    P7_4_5 -->|"result summary"| D23
    P7_4_5 -->|"migration summary"| E4
```

| Process | What it does | Code (file:function or route) |
|---|---|---|
| 7.4.1 Verify Super Admin & Operation | Requires SUPER_ADMIN, a same-host `Origin` header, an operation id, and a reason of 20–1000 characters. Applying (not a dry run) also requires `confirmReplacement` and the preview fingerprint. In the transaction it re-checks that the actor is an ACTIVE super admin. If the operation id already exists in D23 under this revision, it returns the stored summary (idempotent replay); under another revision it returns 409. | `src/app/api/admin/certifications/migrate-catalog/route.ts:POST`; `src/lib/certificationCatalogMigration.ts:migrateCertificationCatalog` |
| 7.4.2 Plan Replacements | Loads the active catalog and every certification, finds rows on retired (subject, topic) pairs, and maps them through `CERTIFICATION_TOPIC_REPLACEMENTS`. Rows mapped to the same tutor and topic are merged, and the highest status wins (CERTIFIED > PENDING > REJECTED; an assessment-based CERTIFIED counts as PENDING). Returns 409 if a mapped target is inactive. Computes a SHA-256 fingerprint of the catalog and certifications. A dry run returns the plan here. | `migrateCertificationCatalog` (plan section) |
| 7.4.3 Back Up Outdated Certifications | Rejects a stale fingerprint. Locks each affected `TutorProfile` row (`SELECT … FOR UPDATE`), then writes a `SeedDataRebuild` row with the gzipped JSON of the outdated rows and mappings plus its SHA-256. | `migrateCertificationCatalog`; `src/lib/classLocks.ts:lockTutorProfile` |
| 7.4.4 Replace Certifications | Creates a replacement certification for each mapped target the tutor does not already hold. Status carries forward, except that assessment-based ones must be re-assessed. Then deletes every outdated row and writes one audit entry per removed row. | `migrateCertificationCatalog` (apply section) |
| 7.4.5 Verify & Record Summary | Re-reads certifications and rolls the whole transaction back if any retired pair remains. Otherwise stores the result summary on the `SeedDataRebuild` row and returns it. | `migrateCertificationCatalog` (verify section) |

## Notes

- **Who can read the catalog:** `GET /api/subjects` needs a signed-in session (`getActiveServerSession`, 401 otherwise) but no particular role. Guests (E1) cannot call it, since there is no session and the proxy matcher skips `/api`. Admins call it as well as learners and tutors: `useSubjectCatalog` is used by `QuestionBankManager`, `ClassModerationTable`, `SessionTestsTable`, `CertificationReviewTable` and `TopicRequestModerationTable`. Level 2 draws the E4 read for that reason.
- **Cache:** reads go through an in-process cache in `src/lib/subjects.ts` (60 s TTL). Every admin write calls `invalidateSubjectCache()` after it commits. The cache is memory, not a data store, so it is not drawn. In a multi-instance deployment another instance can serve the old catalog for up to 60 s.
- **Transactions:** every subject and topic write and its `AuditLog` entry share one `prisma.$transaction`. A topic rename runs the seven-table cascade in that same transaction. The certification migration is one Serializable transaction (timeout 120 s), so any failure rolls back the backup, the replacements and the audit entries together.
- **Topic as a string:** the topic is stored as text in `ClassTopic`, `ClassSession`, `TopicRequestTopic`, `TopicCertification`, `AssessmentQuestion`, `AssessmentAttempt` and `QuestionRequest`. That is why deletes count usage and renames cascade. A subject slug is immutable, so a subject rename never needs a cascade.
- **Side effects of a rename:** APPROVED qualifying questions on the renamed topic go back to UNREVIEWED, and renamed attempts stop counting toward certification (`certificationEligible: false`). Tutors may have to re-qualify.
- **"Merge" exists only in 7.4:** a topic rename onto an existing name is refused with 409. In the certification migration, several retired certifications that map to the same tutor and target topic merge into one row (`mergedSourceGroups`).
- **Static catalog helpers** (`subjectCatalog.ts`, `subjectTopics.ts`, `curriculum.ts`) read bundled JSON (`verifiedSubjectCatalog.json`, `curriculumData.json`) used for seeding and defaults. They are not database stores. The only one this module's routes call is `adminCurriculumNote` in `curriculum.ts`, which reads no data. `catalogGrades.ts` and `normalizeTopic.ts` are pure functions.
- **Notifications:** none. Catalog changes and certification migration do not notify tutors.
