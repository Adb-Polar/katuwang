# Module 5 — Chatbot Assistant

A deterministic, rule-based intent matcher. It has no LLM. Queries it cannot answer are logged so admins can review them at `/admin/chatbot`.

Tables: `chatbot_misses`.

```mermaid
%%{init: {"er": {"curve": "step"}, "flowchart": {"curve": "step"}}}%%
erDiagram
    ChatbotMiss {
        string id PK
        string message
        Role role
        string userId FK
        datetime createdAt
    }

    User |o--o{ ChatbotMiss : "sends"
```

Notes:

- `userId` is nullable. Logged-out visitors can trigger misses.
- The chatbot's intents and FAQ entries are in code (`src/lib/chatbot/`), not in the database.
