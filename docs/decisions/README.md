# Architecture decision records

One file per decision, numbered in the order it was made. These records explain where the running app deliberately differs from the thesis (`docs/thesis/thesis.md`) and why. **A decision record wins over the thesis text.** Check here before you flag something in the thesis as a "missing feature".

The thesis is a snapshot of the original proposal, not a live spec.

## Index

| # | Decision | Date |
|---|---|---|
| [0001](0001-3-roles-only-teacher-moderator-dropped.md) | 3 roles only — "Teacher Moderator" dropped | 2026-09-01 |
| [0002](0002-topic-requests-v2-rollout-caused-local-dev-db-drift-cleanup.md) | Topic-requests-v2 rollout caused local dev-DB drift cleanup | 2026-09-03 |
| [0003](0003-notification-system-scoped-out-of-the-2026-09-04-expansion.md) | Notification system — scoped out of the 2026-09-04 expansion | 2026-09-04 |
| [0004](0004-chatbot-assistant-built-deterministic-no-llm.md) | Chatbot Assistant — built deterministic (no LLM) | 2026-09-04 |
| [0005](0005-subjects-topics-compile-time-enum-admin-editable-tables.md) | Subjects & topics: compile-time enum → admin-editable tables | 2026-09-04 |
| [0006](0006-topic-request-is-called-class-request-in-the-ui.md) | "Topic request" is called "Class request" in the UI | 2026-09-06 |
| [0007](0007-grade-level-is-self-service-on-the-profile-page.md) | Grade level is self-service on the profile page (superseded by 0029) | 2026-09-06 |
| [0008](0008-lucide-icon-set-supersedes-the-no-svg-invariant.md) | Lucide icon set supersedes the no-SVG invariant | 2026-09-10 |
| [0009](0009-live-palette-supersedes-docs-reference-theme-md.md) | Live palette supersedes `docs/reference/theme.md` | 2026-09-10 |
| [0010](0010-learner-reports-for-tutors-classes.md) | Learner reports for tutors & classes | 2026-09-10 |
| [0011](0011-session-pre-post-tests-scoped-per-session-not-per-class.md) | Session pre/post-tests: scoped per session, not per class | 2026-09-10 |
| [0012](0012-session-pre-post-tests-one-question-set-served-twice-not-two.md) | Session pre/post-tests: one question set served twice, not two separate tests | 2026-09-10 |
| [0013](0013-known-unbuilt-modules-all-resolved.md) | Known unbuilt modules — all resolved | 2026-09-10 |
| [0014](0014-email-verification-checked-before-pending-approval.md) | Email verification checked before PENDING approval | 2026-09-14 |
| [0015](0015-classrecommendation-is-not-the-chatbot-s-recommend-classes-f.md) | `ClassRecommendation` is not the chatbot's "recommend classes" feature | 2026-09-14 |
| [0016](0016-certification-decisions-require-qualification-evidence.md) | Certification decisions require qualification evidence | 2026-11-07 |
| [0017](0017-real-certification-uses-a-reviewed-bank.md) | Real certification uses a reviewed bank | 2026-11-07 |
| [0018](0018-session-bank-follows-the-admin-certification-requirement.md) | Session bank follows the admin certification requirement | 2026-11-16 |
| [0019](0019-reports-are-generated-on-demand-peer-reports-stay-double-bli.md) | Reports are generated on demand, peer reports stay double-blind | 2026-11-19 |
| [0020](0020-public-contact-form-for-reaching-an-administrator.md) | Public contact form for reaching an administrator | 2026-11-26 |
| [0021](0021-tutors-can-report-learners.md) | Tutors can report learners | 2026-11-26 |
| [0022](0022-tutor-grade-level-and-section-are-shown-to-learners.md) | Tutor grade level and section are shown to learners | 2026-11-26 |
| [0023](0023-audit-log-is-super-admin-only.md) | Audit log is super-admin only | 2026-11-26 |
| [0024](0024-analytics-lives-on-the-admin-dashboard.md) | Analytics lives on the admin dashboard | 2026-11-26 |
| [0025](0025-sign-up-email-domains-can-be-restricted-google-sign-in-is-de.md) | Sign-up email domains can be restricted; Google sign-in is deferred | 2026-11-26 |
| [0026](0026-no-chat-widget-in-the-admin-portal.md) | No chat widget in the admin portal | 2026-11-28 |
| [0027](0027-suspended-or-banned-tutors-classes-are-hidden-from-learners.md) | Suspended or banned tutors' classes are hidden from learners | 2026-11-30 |
| [0028](0028-docs-layout-diataxis-adrs-changelog.md) | Docs layout: Diátaxis folders, ADRs, short changelog | 2026-12-08 |
| [0029](0029-grade-level-changes-need-admin-approval.md) | Grade-level changes need admin approval (supersedes 0007) | 2026-12-08 |
| [0030](0030-learner-and-tutor-dashboards-carry-analytics.md) | Learner and tutor dashboards carry analytics | 2026-12-08 |

## Adding a decision

Copy the template below into `NNNN-short-title.md`, using the next number. Don't rewrite an accepted record. If a decision changes, write a new record, set the old one's status to `Superseded by NNNN`, and add a row to the index. In the same change, update [`docs/thesis/feature-checklist.md`](../thesis/feature-checklist.md) if a module's status changes.

```markdown
# NNNN. Title

- **Date:** YYYY-MM-DD
- **Status:** Accepted

**Decision:** what we do.

**Thesis text says otherwise:** quote or paraphrase, with its location (omit if not a thesis divergence).

**Why:** who decided, when, and the reason.

**Implication for agents:** the concrete "don't do X" / "do Y instead".
```
