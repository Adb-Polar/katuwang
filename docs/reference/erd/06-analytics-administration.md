# Module 6 — Analytics Dashboard & Administration

Admin audit trail, platform settings (kill switches, quiz limits) and the archive for seeded-data rebuilds. Dashboard charts and downloadable reports are computed on demand from the other modules' tables and are not stored.

Part of the [full ERD](00-full-erd.md). Notation: [README.md](README.md#notation). Tables in this module are drawn with every column; tables from other modules are drawn with only the columns that matter here and are listed under **Context tables**.

**Tables in this module:** `AuditLog`, `PlatformSetting`, `SeedDataRebuild`  
**Context tables:** `User`

```mermaid
erDiagram
    AuditLog {
        string id PK
        string adminId FK
        string action
        string targetType
        string targetId
        text reason "nullable"
        datetime createdAt
    }
    PlatformSetting {
        string key PK
        string value
        datetime updatedAt
    }
    SeedDataRebuild {
        string id PK
        string revision
        string adminId "no FK"
        text reason
        bytes backup
        string backupSha256
        json summary
        datetime createdAt
    }
    User {
        string id PK
        string anonymousId UK
        Role role
        GradeLevel gradeLevel
        AccountStatus status
    }

    User ||--o{ AuditLog : "adminId"
```

## Notes

- `AuditLog.targetType` + `targetId` is a polymorphic pointer (user, class, report, …) and is **not** an FK.
- `SeedDataRebuild.adminId` is a plain column with **no FK**, so the archive survives the admin being removed.
- `PlatformSetting` (`key` PK) and `SeedDataRebuild` have no relationships.
- Admin moderation tables (`ClassAppeal`, `Report`, `ClassRecommendation`, `ContactMessage`) are drawn with the module whose data they act on (2, 3, 1).
