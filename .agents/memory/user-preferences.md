---
type: user
created: 2026-07-18
updated: 2026-08-23
---

# User Preferences

- **Workflow:** Strongly prefers Subagent-Driven Development for multi-step tasks (TDD, isolated tasks, verification before completion).
- **Authentication:** Centralized user accounts with per-tenant exchange linking (UID / API key). Keycloak planned as future auth provider.
- **Architecture Philosophy:** Independent builds per tenant domain with zero cross-tenant code leakage; lean configurations without premature complexity.
