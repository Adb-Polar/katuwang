# Module 5 — Chatbot Assistant

A deterministic intent matcher (no LLM). Its only table logs questions it could not answer, for admins to review at `/admin/chatbot`. The `chatbotEnabled` kill switch is a `PlatformSetting` row.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `ChatbotMiss`  
**Context tables:** `User`, `PlatformSetting`

```mermaid
erDiagram
    ChatbotMiss {
        string id PK
        text message
        Role role
        string userId FK "nullable"
        datetime createdAt
    }
    User {
        string id PK
        string anonymousId UK
        Role role
        GradeLevel gradeLevel
        AccountStatus status
    }
    PlatformSetting {
        string key PK
        string value
        datetime updatedAt
    }

    User |o--o{ ChatbotMiss : "userId"
```

## Notes

- `ChatbotMiss.userId` is optional; with no `onDelete` given, Prisma's default for an optional relation is `SetNull`, so deleting the user keeps the row and clears the link. `role` is stored on the row so the log stays meaningful without the user.
- Class recommendations from the chatbot read `TutorClass` / `ClassTopic` at query time and store nothing.
- `PlatformSetting` is a key/value table with no relations; drawn here as context; module 6 owns it.
