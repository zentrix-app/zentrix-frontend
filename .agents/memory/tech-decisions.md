---
type: project
created: 2026-07-18
updated: 2026-08-23
---

# Technical Decisions

- **Framework & Runtime:** Next.js 16.2.1 (App Router) with Turbopack, React 19, and Bun runtime.
- **Multi-Tenant Architecture:** File-based configuration in `src/tenants/<tenant_id>/` with build-time isolation (`APP_TENANT=<id> bun run build`), producing standalone deployment artifacts per domain.
- **Authentication Abstraction:** Centralized Auth Abstraction layer in `src/lib/auth/` (`useAppUser()`, `useAppAuth()`) wrapping Clerk currently, engineered for zero-refactor migration to Keycloak OIDC.
- **Client Service Layer:** Standardized in `src/lib/services/` using Class-based `BaseService` extending native `fetch` with Smart Mock Fallbacks for offline backend development.
- **Server API Gateway:** Centralized forwarding proxy in `src/lib/gateway/genericProxy.ts` routing `/api/[service]/[...path]` to microservices with standardized response wrappers.
- **Navigation & RBAC:** Instant client-side RBAC based on user tiers (`F0`, `F1`, `F2`) using `useFilteredNavGroups()` and Clerk/Keycloak metadata.
- **URL State Management:** `nuqs` v2 for URL search params synchronization with shallow routing for table filters and tree node selections.
