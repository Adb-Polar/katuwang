# Plan: "Oedipus the King" static website (Classical Age), red-figure vase style

## Context
The user is building a personalized static website on the Classical Age for a literature course. The content base is already extracted from the user's two decks:
- `docs/reference/oedipus-the-king.md`, covering Sophocles, the story, the Aristotelian analysis, Gender/SDG 5 and Philippine law, with a full reference list.
- `docs/reference/poetics-of-aristotle.md`, covering mimesis, the six parts, hamartia, the unities and catharsis.

**Choices the user made:**
- **Subject:** *Oedipus the King*, read through Aristotle's *Poetics*.
- **Style:** red-figure vase.
- **Gender/SDG 5:** the deck's Gender/SDG 5 and Philippine-law material goes inside "How it resonates today", labelled as the presenters' analysis.
- **Location:** a plain HTML/CSS/JS folder in this repo, separate from the Katuwang Next.js app.

**Required sections:**
- Author
- Era, society and milieu
- Summary: characters, setting, story
- Analysis
- Themes and the motifs they come from
- Symbols
- Dramatic conventions: the classical unities and where they are violated, noble birth, tragic flaw, free will
- References and conclusion
- How it resonates today

## Location & files
New top-level folder `classical-age/`, outside `src/`, so the Next.js build, lint and tests are untouched. The site needs no build step: open `index.html` directly.
- `classical-age/index.html`: one long page, one `<section>` per required part, sticky nav.
- `classical-age/css/style.css`: theme, layout, ornaments.
- `classical-age/js/main.js`: small progressive enhancements. The page must also read fully with JS off.
- `classical-age/README.md`: how to open it, and its content sources.
- Inline SVG for all ornaments and figures, so there are no image files and no copyright questions.

Check `eslint.config.mjs` and `tsconfig.json` so they don't pick up `classical-age/js`. Add an ignore entry only if `pnpm lint` flags it.

## Visual design: "red-figure vase"
- **Palette:** black glaze `#1a1410` background, terracotta `#c8643b` / `#d9824f` for figures and headings, cream `#f3e6cf` body text, a little white `#fbf6ec` for added-white details. Check all text pairs for WCAG AA contrast; body text stays cream on black.
- **Type:** Cinzel (display, letter-spaced caps) and Cormorant Garamond (body) from Google Fonts, with `Georgia, serif` fallbacks so the page still works offline.
- **Ornaments:**
  - Meander (Greek key) bands between sections, drawn as a repeating SVG pattern.
  - Egg-and-dart and laurel rule lines.
  - Section headers in a "vase frieze" panel.
- **Hero:** an amphora silhouette (SVG path) holding the title "Oedipus the King", with a slow torch-flicker glow.
- **Section framing:**
  - Each major section is styled as a **"band" of the vase**, with Greek numerals (Α, Β, Γ…) as section markers.
  - The Summary is told as the play's structure: Prologue → Parodos → Episodes I–IV / Stasima → Exodos.
- **Motion:** scroll-reveal fade/rise, disabled under `prefers-reduced-motion`.
- **Responsive:** single column with a collapsible nav at 390 px wide, and no horizontal overflow.

## Content per section (sources: the two reference docs; additions from general knowledge marked †)
1. **Hero and overview:** title, "Sophocles, c. 429 BCE", and a one-line hook about fate and self-knowledge.
2. **Α · The Author:** Sophocles 496–406 BCE, born at Colonus, his offices (treasurer, general with Pericles, priest), his innovations (third actor, scene-painting), and the seven surviving plays.
3. **Β · The Age:**
   - Athens in the 5th century BCE: the Periclean golden age and democracy.
   - The City Dionysia festival and the tragic competition, with a theatre-of-Dionysus diagram (orchestra, skene, theatron) as SVG.†
   - The dithyramb origin of tragedy (from the Poetics deck).
   - The plague of Athens in 430 BCE and the Peloponnesian War as the play's backdrop.†
   - A status card for women in the polis, which sets up section Θ.
4. **Γ · Summary:**
   - **Setting:** Thebes, before the palace, one day.
   - **Characters:** "pottery shard" cards for Oedipus, Jocasta, Creon, Tiresias, the Priest, the Corinthian Messenger, the Herdsman, the Second Messenger, the Chorus of Theban Elders, Antigone and Ismene. Each card is a `<details>` element, so it works without JS.
   - **Story:** a timeline of revelations in dramatic order, with backstory (Laius's oracle, the exposure, the crossroads, the Sphinx) shown separately from the stage action.
5. **Δ · Analysis (salient points):**
   - The complex plot: reversal and recognition fused in the Corinthian messenger / Herdsman scene.
   - Dramatic irony and the curse Oedipus lays on himself.
   - Stichomythia in the duels with Tiresias and Creon.
   - The Chorus as emotional rhythm.
   - Spectacle kept offstage.
   - Catharsis: "my own hand alone".
   - The six Aristotelian parts, each mapped to its *Oedipus* example as a ranked frieze.
6. **Ε · Themes & Motifs:** each theme card shows the motifs it grows from.†
   - Fate vs. free will ← oracles, prophecy, the crossroads.
   - Knowledge and ignorance ← sight/blindness, questioning and inquiry.
   - Identity ← the swollen feet and the name Oedipus ("swell-foot"), the riddle.
   - Pollution and order ← the plague.
   - Pride and the limits of power ← hubris toward Tiresias and Creon.
7. **Ζ · Symbols:**† eyes and blindness, the crossroads, Oedipus's feet and name, the Sphinx's riddle (the "three ages of man" as an SVG), the plague, and Jocasta's brooches.
8. **Η · Conventions:**
   - **The three unities.**
     - **Kept:** the play has one action, takes place in one place, and fits within one day.
     - **Strained:**† Aristotle himself calls the crime and backstory "outside the plot" (Poetics Ch. 15/24). The timing of the messenger's arrival is a coincidence. The unity of place is a Renaissance codification Aristotle never stated, per the deck.
   - **Noble birth:** king and son of a king.
   - **Tragic flaw / hamartia:** an error, not a crime. The site gives the deck's error vs. flaw distinction.
   - **Free will vs. fate.**
   - **Chorus and offstage violence.**
9. **Θ · How it resonates today:**
   - A general part: Freud, modern staging and translation, investigative-story structure (from the Poetics deck's three-act / Field / McKee point), and self-deception.
   - The deck's **Gender, Power & SDG 5** material: the patriarchal world of the play, the double standard, and the comparison table of the play's world vs. Philippine law, as a side-by-side comparator.
     - The "Would perpetrators be sanctioned?" analysis goes in a callout labelled **"Presenters' analysis, not legal advice."**
10. **Ι · Conclusion and References:**
    - A conclusion that brings together fate, choice and catharsis.
    - The deck's full reference list, kept verbatim with its links: the Philippine laws, CEDAW, PCW, Butcher's *Poetics*, Yeats 1928, Freud, Britannica, ThoughtCo, pwcenter.
    - Sources I added (†) are listed separately, and the site states that they are general background.
11. **Footer:** "By Keiron Mirandilla & John Airo Abion" (from the deck's presenter credit), and the course context.

**Quotes:** use only the short lines quoted in the decks (Yeats 1928, attributed as an adaptation). Any added quotation comes from Jebb's 1887 public-domain translation, attributed as such.

## JS enhancements (`main.js`, about 100 lines, no dependencies)
- Scroll-spy that highlights the current nav item.
- Mobile nav toggle.
- An IntersectionObserver for reveal animations.
- Glossary terms (peripeteia, anagnorisis, hamartia, hubris, stichomythia, stasimon…) shown as `<abbr>` with a tap/hover tooltip. The definitions are taken from the reference docs' glossaries.

## Project bookkeeping (per CLAUDE.md)
- Copy this plan to `docs/plans/classical-age-site.md`.
- Add Changes.md entry 86 (overview row and a Part 86 section).
- Add a `[ ]` line to `docs/backlog/TOTEST.txt`: "open classical-age/index.html on desktop and phone; check nav, cards, reveal, tooltips."
- No commit or push unless the user asks.

## Verification
1. Run `pnpm lint` and `pnpm exec tsc --noEmit` to confirm the new folder doesn't affect the app. No need to run `pnpm test`, since no app code changes.
2. Run a Playwright script from the scratchpad that loads `file://…/classical-age/index.html`:
   - Screenshot at 1280 px and at a 390 px phone size.
   - Assert there are no console errors.
   - Assert `scrollWidth <= innerWidth`.
   - Assert every section id from the nav exists.
   - Assert all `<details>` cards open.
   - Run again with JS disabled and confirm all content is visible.
3. Check the palette's contrast ratios, for example with a small node script using the WCAG formula.
4. Look at the screenshots myself, then send the desktop and phone screenshots to the user.
