# Documentation & AI Memory System Refactoring Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor and standardize all project documentation in `docs/` and persistent AI memory in `.agents/memory/`, removing external legacy artifacts and aligning all documents with the new Multi-Tenant White-Label architecture.

**Architecture:** Consolidate fragmented/outdated API documents into `docs/api-architecture.md`, rewrite `spec.md`, `themes.md`, `nav-rbac.md`, and `auth-setup.md`, and rebuild `.agents/memory/` files to accurately describe the Zentrix Admin Dashboard stack.

**Tech Stack:** Markdown documentation, Next.js 16 (App Router), Tailwind CSS v4 OKLCH theming, Clerk + Keycloak Auth Abstraction, TanStack Query, Bun runtime.

## Global Constraints

- **Zero Legacy Artifacts:** No references to `agent-FE`, `hailstone-labs`, or `AG Kit` are permitted in any markdown files.
- **Accurate Code Paths:** All paths in documentation must match current files (`src/lib/services/`, `src/lib/gateway/`, `src/tenants/`, `src/lib/auth/`).
- **Clean Git Commits:** Each task must be committed independently with conventional commit messages.

---

### Task 1: Refactor `docs/spec.md` with Multi-Tenant Architecture

**Files:**
- Modify: `docs/spec.md`

**Details:**
- Update Section 1 to describe the White-label Multi-tenant architecture.
- Update Section 3.2 to remove the obsolete `ExchangeSelector` grid, specifying that `/dashboard/exchange-manager` directly resolves the active tenant's exchange.
- Update Section 4 (Tech Stack) with `src/tenants/` configuration, tenant CLI commands, and Auth Abstraction layer (`src/lib/auth/`).

- [ ] **Step 1: Update `docs/spec.md`**

Write the updated content to `docs/spec.md` aligning with the latest Multi-Tenant architecture.

- [ ] **Step 2: Verify no legacy `ExchangeSelector` flow remains in `docs/spec.md`**

Run grep check: `grep -i "ExchangeSelector" docs/spec.md` (must return no active references or clarify that it has been bypassed for direct tenant exchange details).

- [ ] **Step 3: Commit**

```bash
git add docs/spec.md
git commit -m "docs: update spec.md with multi-tenant architecture and direct exchange manager flow"
```

---

### Task 2: Consolidate API Documentation into `docs/api-architecture.md`

**Files:**
- Create: `docs/api-architecture.md`
- Delete: `docs/api-gateway.md`
- Delete: `docs/client-api-gateway.md`

**Details:**
- Document Server API Gateway (`src/lib/gateway/genericProxy.ts`, `src/lib/gateway/response.ts`, `src/app/api/`) connecting to Zentrix backend services (`auth`, `broker`, `overview`, `affiliate`, `analytics`, `notifications`, `stream`).
- Document Client Service Layer (`src/lib/services/base.service.ts`, `auth.service.ts`, `broker.service.ts`, `overview.service.ts`) with Smart Mock Fallback mechanisms.

- [ ] **Step 1: Create `docs/api-architecture.md`**

Write comprehensive, clean documentation of both server gateway and client service layers.

- [ ] **Step 2: Remove deprecated files**

```bash
git rm docs/api-gateway.md docs/client-api-gateway.md
```

- [ ] **Step 3: Commit**

```bash
git add docs/api-architecture.md
git commit -m "docs: consolidate api gateway and client service documentation into api-architecture.md"
```

---

### Task 3: Create `docs/auth-setup.md` and Remove Obsolete `docs/clerk_setup.md`

**Files:**
- Create: `docs/auth-setup.md`
- Delete: `docs/clerk_setup.md`

**Details:**
- Document Clerk setup and environment variables (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`).
- Document Auth Abstraction layer (`src/lib/auth/types.ts`, `useAppUser()`, `useAppAuth()`).
- Document Keycloak readiness and OIDC migration path.

- [ ] **Step 1: Create `docs/auth-setup.md`**

Write the complete auth architecture and setup guide.

- [ ] **Step 2: Remove deprecated `docs/clerk_setup.md`**

```bash
git rm docs/clerk_setup.md
```

- [ ] **Step 3: Commit**

```bash
git add docs/auth-setup.md
git commit -m "docs: create auth-setup.md covering Clerk and Keycloak-ready auth abstraction"
```

---

### Task 4: Refactor `docs/themes.md` and `docs/nav-rbac.md`

**Files:**
- Modify: `docs/themes.md`
- Modify: `docs/nav-rbac.md`

**Details:**
- In `docs/themes.md`: Replace old `[data-theme]` runtime guide with the new **Tailwind CSS v4 OKLCH Tenant Theming** in `src/tenants/<tenant_id>/theme.css` and `bun run tenant:create`.
- In `docs/nav-rbac.md`: Update hook integration to use `useAppUser()` from `@/lib/auth`.

- [ ] **Step 1: Update `docs/themes.md`**
- [ ] **Step 2: Update `docs/nav-rbac.md`**
- [ ] **Step 3: Commit**

```bash
git add docs/themes.md docs/nav-rbac.md
git commit -m "docs: update themes.md for tenant OKLCH theming and nav-rbac.md for auth abstraction"
```

---

### Task 5: Refactor `.agents/memory/` Knowledge Base

**Files:**
- Modify: `.agents/memory/MEMORY.md`
- Modify: `.agents/memory/tech-decisions.md`
- Modify: `.agents/memory/project-conventions.md`
- Modify: `.agents/memory/user-preferences.md`
- Modify: `.agents/memory/feedback-history.md`

**Details:**
- Purge all AG Kit references.
- Document Zentrix conventions, multi-tenant architecture, BaseService smart mocks, and verified user preferences.

- [ ] **Step 1: Update `.agents/memory/MEMORY.md`**
- [ ] **Step 2: Update `.agents/memory/tech-decisions.md`**
- [ ] **Step 3: Update `.agents/memory/project-conventions.md`**
- [ ] **Step 4: Update `.agents/memory/user-preferences.md`**
- [ ] **Step 5: Update `.agents/memory/feedback-history.md`**
- [ ] **Step 6: Commit**

```bash
git add .agents/memory/
git commit -m "docs(memory): update AI memory files with Zentrix architecture and conventions"
```

---

### Task 6: Audit & End-to-End Consistency Verification

**Files:**
- Scan: `docs/` and `.agents/memory/`

- [ ] **Step 1: Search for any residual legacy keywords (`agent-FE`, `hailstone-labs`, `AG Kit`)**
- [ ] **Step 2: Verify all markdown links and path references are valid**
- [ ] **Step 3: Verify clean git status**
