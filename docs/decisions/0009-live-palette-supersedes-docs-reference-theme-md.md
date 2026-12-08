# 0009. Live palette supersedes `docs/reference/theme.md`

- **Date:** 2026-09-10
- **Status:** Accepted

**Decision:** The authoritative theme is the `@plugin "daisyui/theme"` block in
`src/app/globals.css`. `docs/reference/theme.md` has been retired to a pointer at
that block.

**Doc said otherwise:** the old `theme.md` documented an earlier palette
(`--color-primary: oklch(69% 0.17 162.48)` bright emerald, `--color-secondary:
oklch(0% 0 0)` pure black, `--color-accent: oklch(62% 0.265 303.9)` vivid violet).
The shipped palette is muted deep teal / ube violet / marigold gold
(`oklch(40% 0.09 174)` / `oklch(48% 0.16 300)` / `oklch(76% 0.14 80)`). Anyone
building from the old file got the wrong colours.

**Why:** the palette was retuned during implementation (warm-neutral surfaces,
role colours pulled apart in hue so gold and orange-red don't collide) and
`theme.md` was never regenerated. One source of truth is `globals.css`.

**Implication for agents:** read colour tokens from `src/app/globals.css`, never
from `theme.md`. The `--kt-*` derived tokens (tints, badge text, muted/faint)
live in the same file just below the theme block.
