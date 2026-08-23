# Design Document: Documentation & AI Memory System Refactoring

- **Date:** 2026-08-23
- **Status:** Approved
- **Target Release:** Zentrix Admin Dashboard v1.1.0

---

## 1. Overview & Objectives

This design outlines the comprehensive cleanup, restructuring, and modernization of the project documentation (`docs/`) and AI agent persistent memory (`.agents/memory/`).

### Core Objectives:
1. **Purge Residual Artifacts:** Remove all residual code snippets, external absolute paths (`agent-FE`, `hailstone-labs`), and non-Zentrix toolkits (`AG Kit`).
2. **Align with Multi-Tenant Architecture:** Synchronize `spec.md`, `themes.md`, `nav-rbac.md`, and auth documentation with the newly implemented Multi-Tenant White-Label architecture (`src/tenants/`, tenant CLI tools, direct exchange navigation).
3. **Consolidate API Documentation:** Merge `api-gateway.md` and `client-api-gateway.md` into a single, clean, accurate guide: `docs/api-architecture.md` (covering `src/lib/gateway/` and `src/lib/services/`).
4. **Establish Keycloak Readiness in Auth Docs:** Rename `docs/clerk_setup.md` to `docs/auth-setup.md` and document the Auth Abstraction layer (`src/lib/auth/`) alongside Clerk and future Keycloak migration steps.
5. **Clean & Ground Agent Memory:** Rebuild `.agents/memory/` so all AI agents maintain accurate knowledge of project conventions, technical decisions, and user preferences.

---

## 2. Directory Structure After Refactoring

```text
docs/
├── spec.md                          # Updated SRS with Multi-Tenant & Direct Exchange flow
├── api-architecture.md              # Consolidated Gateway & Client Service Layer guide
├── auth-setup.md                    # Auth setup guide (Clerk + Keycloak adapter)
├── nav-rbac.md                      # Navigation RBAC & Tier permission guide
├── themes.md                        # Tailwind CSS v4 OKLCH tenant theming guide
├── forms.md                         # TanStack Form + Zod reference (Retained)
└── superpowers/                     # Historical design specs & implementation plans
    ├── specs/
    └── plans/

.agents/memory/
├── MEMORY.md                        # Master index of persistent project memory
├── tech-decisions.md                # Architecture & technical decisions for Zentrix
├── project-conventions.md           # Coding standards, icons, styling, git workflow
├── user-preferences.md              # Durable user preferences & operational modes
└── feedback-history.md              # Historical user feedback and decisions
```

---

## 3. Detailed Specification by File

### 3.1. `docs/` Refactoring

#### A. `docs/spec.md` (Update)
- Update **Section 1 (System Overview)**: Reflect white-label multi-tenant scope with independent tenant builds and domains.
- Update **Section 3.2 (Page 2: Quản lý Sàn)**:
  - Remove obsolete Phase 1 (`ExchangeSelector` grid).
  - Specify that `/dashboard/exchange-manager` directly resolves the active tenant's exchange details (`tenant.exchange.id`).
  - Document the `LinkExchangeBanner` behavior when an exchange account is not yet linked.
- Update **Section 4 (Tech Stack)**:
  - Add `src/tenants/` file-based tenant architecture and CLI tooling (`bun run tenant:...`).
  - Add Auth Abstraction layer (`src/lib/auth/`) with Clerk adapter and Keycloak migration path.
  - Update Next.js version to 16.2.1 with Turbopack.

#### B. `docs/api-architecture.md` (New - Replaces `api-gateway.md` & `client-api-gateway.md`)
- **Server Gateway Layer (`src/lib/gateway/` & `src/app/api/`)**:
  - Catch-all routes forwarding to backend microservices: `auth`, `broker`, `overview`, `affiliate`, `analytics`, `notifications`, `stream`.
  - `createProxyHandler` and `createRouteHandlers` in `src/lib/gateway/genericProxy.ts`.
  - Standardized response wrappers (`successResponse`, `errorResponse` in `src/lib/gateway/response.ts`).
  - Clerk token extraction and service API keys.
- **Client Service Layer (`src/lib/services/`)**:
  - Class-based `BaseService` extending native `fetch` with Smart Mock Fallback mechanisms.
  - Feature services: `authService`, `brokerService`, `overviewService`.
  - Complete elimination of old `agent-FE` / `hailstone-labs` references.

#### C. `docs/auth-setup.md` (Rename from `docs/clerk_setup.md` & Update)
- Setup instructions for Clerk (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`).
- Documentation of `src/lib/auth/`:
  - `useAppUser()` and `useAppAuth()` hooks.
  - `AuthUser` unified model and `linkedExchanges` metadata mapping.
  - Architectural guide for swapping Clerk with Keycloak OIDC adapter.

#### D. `docs/themes.md` (Refactor)
- Shift from legacy runtime `[data-theme]` switching to **Tailwind CSS v4 OKLCH Tenant Theming**:
  - Configuration in `src/tenants/<tenant_id>/theme.css`.
  - Color variables (`--primary`, `--ring`, `--sidebar-primary`, etc.) in OKLCH format.
  - Creating and validating new tenant themes via `bun run tenant:create <id>`.

#### E. `docs/nav-rbac.md` (Update)
- Document client-side RBAC based on `useAppUser()` tier (`F0`, `F1`, `F2`).
- Navigation configuration in `src/config/nav-config.ts` and filtering via `useFilteredNavGroups()`.

#### F. Delete Deprecated Files
- Remove `docs/api-gateway.md`
- Remove `docs/client-api-gateway.md`
- Remove `docs/clerk_setup.md` (replaced by `docs/auth-setup.md`)

---

### 3.2. `.agents/memory/` Refactoring

#### A. `.agents/memory/MEMORY.md`
```markdown
# Memory Index

## Project
- [project] Multi-Tenant White-Label architecture with isolated build commands → tech-decisions.md
- [project] Client Service Layer in src/lib/services/ with Smart Mock Fallbacks → tech-decisions.md
- [project] Auth Abstraction layer in src/lib/auth/ (Clerk current, Keycloak ready) → tech-decisions.md
- [project] Coding standards: TypeScript strict, Icons registry, Tailwind v4 OKLCH → project-conventions.md
- [project] Subagent-Driven Development preferred for implementation tasks → user-preferences.md
```

#### B. `.agents/memory/tech-decisions.md`
- Next.js 16.2.1 App Router with Turbopack and React 19.
- File-based Multi-Tenant architecture (`src/tenants/<tenant_id>/`) with build-time isolation (`APP_TENANT=<id> bun run build`).
- Auth Abstraction Layer (`src/lib/auth/`) wrapping Clerk and preparing for Keycloak.
- Centralized Client API Gateway services in `src/lib/services/` using `BaseService` with smart mock fallback.
- Client-side RBAC navigation using `useFilteredNavGroups()` and tier-based permissions (`F0`, `F1`, `F2`).
- URL State synchronization with `nuqs` v2.

#### C. `.agents/memory/project-conventions.md`
- **Git Workflow:** Feature/fix branches (`feature/*`, `fix/*`).
- **TypeScript:** Strict mode enabled, explicit return types for services, typed interfaces.
- **Icons:** All icons MUST come from `@/components/icons`. Never import from `@tabler/icons-react` directly.
- **Styling:** Tailwind CSS v4 OKLCH color variables and `cn()` utility.
- **Tenant Tooling:** Use `bun run tenant:create`, `bun run tenant:list`, `bun run tenant:validate`.

#### D. `.agents/memory/user-preferences.md`
- Execution Style: Subagent-Driven Development with independent test verification per task.
- Authentication Architecture: Centralized account with per-tenant exchange linking. Keycloak planned as future auth provider.
- Clean Architecture: Prefer type-safety, clean cutovers, and zero dead code.

#### E. `.agents/memory/feedback-history.md`
- 2026-08-23: Feature flags omitted from tenant config to keep broker configuration lean.
- 2026-08-23: Independent builds per tenant domain must remain completely isolated without cross-tenant impact.

---

## 4. Verification Plan

1. **Dead Link & Path Verification:** Verify no `docs/` or `.agents/memory/` files contain references to `agent-FE`, `hailstone-labs`, or `AG Kit`.
2. **Schema & Code Alignment:** Verify that all documented paths (`src/tenants/`, `src/lib/auth/`, `src/lib/services/`) match existing codebase files accurately.
3. **Format & Consistency:** Verify all markdown files pass markdown formatting checks.
