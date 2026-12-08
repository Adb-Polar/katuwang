# 0024. Analytics lives on the admin dashboard

- **Date:** 2026-11-26
- **Status:** Accepted

**Decision:** `/admin` is the single dashboard: stat cards, "Needs attention", then the
analytics charts with period / role / grade / subject filters. `/admin/reports` redirects
there; "Recent activity" was removed from the dashboard.

**Why:** Project owner, 2026-11-26 ("combine dashboard and analytic page", "remove recent
activity").

**Implication for agents:** Do not recreate a separate analytics page or a recent-activity
feed. `GET /api/admin/reports` is the charts' data source; `GET /api/admin/report` (singular)
is the PDF/CSV export.
