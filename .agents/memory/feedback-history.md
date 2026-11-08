---
type: feedback
created: 2026-07-18
updated: 2026-08-23
---

# Feedback History

- **2026-08-23:** Feature flags omitted from tenant configuration to keep broker setup lean and straightforward.
- **2026-08-23:** Independent builds per tenant (`APP_TENANT=<id> bun run build`) must be strictly isolated and never affect other tenants or domains.
