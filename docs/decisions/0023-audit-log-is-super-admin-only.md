# 0023. Audit log is super-admin only

- **Date:** 2026-11-26
- **Status:** Accepted

**Decision:** Only `SUPER_ADMIN` can read audit-log entries: the page, its API, the CSV/PDF
export scope, the per-user "Recent moderation history" and the "View audit log" links.
Standard admins still write to it through their actions.

**Why:** Project owner, 2026-11-26. The log names which administrator did what.

**Implication for agents:** Guard any new audit-log read with `requireSuperAdminSession()` /
`isSuperAdminRole()`. Do not add audit entries to admin-visible pages.
