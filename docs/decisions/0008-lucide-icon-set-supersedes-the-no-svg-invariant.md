# 0008. Lucide icon set supersedes the no-SVG invariant

- **Date:** 2026-09-10
- **Status:** Accepted

**Decision:** The app uses `lucide-react` for navigation, row, action, and status
icons (imported in ~70 files). The Fragment Mono letter-tile survives only as the
nav-group glyph (`.kt-ic`).

**Design doc says otherwise:** `design/ROUND-2-CONTEXT.md` invariant #6 ("No
pictographic SVG icons — letter-tiles / text glyphs only") and its "Prohibited
normalisation" section both ban an SVG icon set. That invariant is now marked
SUPERSEDED in place.

**Why:** ROUND-2's own "Open issues carried into Round 2 verification" flagged the
letter-tiles as a placeholder — "decide keep-letters vs. icon-font vs. CSS icons
(no SVG) at implementation." Lucide was chosen at implementation for legibility
and coverage; the decision was just never written down. Recorded now per the
`CLAUDE.md` rule.

**Implication for agents:** Lucide icons are fine to use and add. Do not "restore"
letter-tiles for row/action icons. Keep icons decorative (`aria-hidden`) with a
real text label alongside.
