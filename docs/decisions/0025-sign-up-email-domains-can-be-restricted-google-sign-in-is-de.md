# 0025. Sign-up email domains can be restricted; Google sign-in is deferred

- **Date:** 2026-11-26
- **Status:** Accepted

**Decision:** Admins can list allowed email domains (`allowedEmailDomains` platform setting,
empty = any). It applies to new registrations and admin invitations, never to existing
accounts. Google sign-in was requested and then explicitly deferred by the owner on the
same day; it is not built.

**Implication for agents:** Do not add an OAuth provider or make `User.password` optional
without a new go-ahead. A Google account cannot supply role, grade level, section or
consent, so a first sign-in would need an onboarding step — design that first.
