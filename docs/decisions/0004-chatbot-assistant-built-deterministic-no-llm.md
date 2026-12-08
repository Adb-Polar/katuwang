# 0004. Chatbot Assistant — built deterministic (no LLM)

- **Date:** 2026-09-04
- **Status:** Accepted

**Decision:** Module 5 shipped as a rule-based intent matcher — tokenise the
message, score it against a fixed catalogue of ~25 role-aware intents + a
15-entry FAQ knowledge base by keyword/synonym/regex overlap, and return a
predefined response (optionally with a deep link or, for the learner
recommendation intent, live class matches from `rankMatches`). See
`docs/explanation/chatbot.md` and Changes.md Part 19.

**Thesis alignment:** this matches the thesis exactly — it describes
"intent-based response logic" and the delimitations say "no free-form
generative chat". There is no LLM, no external NLP service, and no new
runtime dependency.

**Implications for agents:**
- Don't add an LLM/generative layer to the chatbot — it's out of scope by
  the thesis delimitation, not a limitation to "fix".
- The FAQ set in `src/lib/chatbot/faq.ts` is a **starter** — the thesis wants
  it refined from TRIS stakeholder interviews. Grow it from the
  `chatbot_misses` table (unmatched queries logged there).
- The only new table is `ChatbotMiss`.
- The widget is gated by the `chatbotEnabled` platform setting (default ON).

**Update (2026-09-10):** a usability pass shipped the same day (Changes.md
Part 30) and later growth means the numbers above are historical. Current
state: **~35** role-aware intents, a **26-entry** FAQ knowledge base, typo
tolerance + a length-normalised confidence gate in `classifier.ts`, and an
**admin review page at `/admin/chatbot`** (`ChatbotMissesTable`, backed by
`GET /api/admin/chatbot-misses`) that groups misses by role + normalised
wording — the "grow from misses" loop is now closed in-app, no need to read
the table directly. See `docs/explanation/chatbot.md` for the live architecture.
