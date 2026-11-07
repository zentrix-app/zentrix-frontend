---
type: project
created: 2026-07-18
updated: 2026-08-23
---

# Technical Decisions

- **Framework & Runtime:** Next.js 16.2.1 (App Router) with Turbopack, React 19, and Bun runtime.
- **Multi-Tenant Architecture:** File-based configuration in `src/tenants/<tenant_id>/` with build-time isolation (`APP_TENANT=<id> bun run build`), producing standalone deployment artifacts per domain.
- **Authentication Architecture:** Native Go Auth via Next.js 16 Route Handlers BFF and secure `httpOnly` cookies (`zentrix_access_token`, `zentrix_refresh_token`). Zero third-party auth vendor dependencies.
- **Client Service Layer:** Standardized in `src/lib/services/` using Class-based `BaseService` extending native `fetch` with Smart Mock Fallbacks for offline backend development.
- **Server API Gateway:** Centralized forwarding proxy in `src/lib/gateway/generic-proxy.ts` routing `/api/[service]/[...path]` to Go backend microservices (Auth, Broker, Wallet, Payout, Notification) via Kong API Gateway.
- **Navigation & RBAC:** Client-side RBAC based on user tiers (`F0`, `F1`, `F2`, `admin`) using `useFilteredNavGroups()` and token claims.
- **PR #11 Frontend Migration (2026-11-07):** Phased migration for Go microservices refactoring: Dead code cleanup, BFF Gateway routes for `wallet-svc` & `payout-svc`, atomic balance updates, EVM single-default payout wallet management, and on-chain payout tracking.
- **URL State Management:** `nuqs` v2 for URL search params synchronization with shallow routing for table filters and tree node selections.
