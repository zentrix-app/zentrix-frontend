# Source File Naming & Location Standardization Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Standardize codebase file names and paths: rename genericProxy to kebab-case, relocate UserAvatarProfile to layout components, and normalize pure hook extensions to `.ts`.

**Architecture:** Systematic file renaming and move operations paired with import path updates across API route handlers and layout components to achieve 100% adherence to project kebab-case conventions and clean directory hierarchy.

**Tech Stack:** Next.js 16 (App Router), TypeScript 5.7, Bun.

## Global Constraints
- Zero broken imports across all `.ts` and `.tsx` files.
- `bun test` and `APP_TENANT=binance bun run build` must succeed with zero errors.

---

### Task 1: Rename genericProxy to generic-proxy and Update Route Imports

**Files:**
- Move: `src/lib/gateway/genericProxy.ts` ➡️ `src/lib/gateway/generic-proxy.ts`
- Modify: `src/app/api/[...path]/route.ts`
- Modify: `src/app/api/affiliate/[...path]/route.ts`
- Modify: `src/app/api/analytics/[...path]/route.ts`
- Modify: `src/app/api/auth/[...path]/route.ts`
- Modify: `src/app/api/broker/[...path]/route.ts`
- Modify: `src/app/api/notifications/[...path]/route.ts`
- Modify: `docs/api-architecture.md`

**Interfaces:**
- Consumes: None
- Produces: `src/lib/gateway/generic-proxy.ts` exporting `createProxyHandler` and `createRouteHandlers`

- [ ] **Step 1: Move file using git mv**
```bash
git mv src/lib/gateway/genericProxy.ts src/lib/gateway/generic-proxy.ts
```

- [ ] **Step 2: Update route handlers and docs to import from `@/lib/gateway/generic-proxy`**
Update import in:
- `src/app/api/[...path]/route.ts`
- `src/app/api/affiliate/[...path]/route.ts`
- `src/app/api/analytics/[...path]/route.ts`
- `src/app/api/auth/[...path]/route.ts`
- `src/app/api/broker/[...path]/route.ts`
- `src/app/api/notifications/[...path]/route.ts`
- `docs/api-architecture.md`

- [ ] **Step 3: Commit changes**
```bash
git add src/lib/gateway/ src/app/api/ docs/api-architecture.md
git commit -m "refactor(gateway): rename genericProxy.ts to kebab-case generic-proxy.ts"
```

---

### Task 2: Relocate UserAvatarProfile to Layout Directory

**Files:**
- Move: `src/components/user-avatar-profile.tsx` ➡️ `src/components/layout/user-avatar-profile.tsx`
- Modify: `src/components/layout/app-sidebar.tsx`
- Modify: `src/components/layout/user-nav.tsx`

**Interfaces:**
- Consumes: None
- Produces: `src/components/layout/user-avatar-profile.tsx` exporting `UserAvatarProfile`

- [ ] **Step 1: Move file using git mv**
```bash
git mv src/components/user-avatar-profile.tsx src/components/layout/user-avatar-profile.tsx
```

- [ ] **Step 2: Update import paths in `app-sidebar.tsx` and `user-nav.tsx`**
Update import from:
`import { UserAvatarProfile } from '@/components/user-avatar-profile';`
to:
`import { UserAvatarProfile } from './user-avatar-profile';`

- [ ] **Step 3: Commit changes**
```bash
git add src/components/layout/
git commit -m "refactor(layout): move user-avatar-profile to layout components directory"
```

---

### Task 3: Standardize Hook Extensions to .ts

**Files:**
- Move: `src/hooks/use-mobile.tsx` ➡️ `src/hooks/use-mobile.ts`
- Move: `src/hooks/use-debounce.tsx` ➡️ `src/hooks/use-debounce.ts`
- Move: `src/hooks/use-callback-ref.tsx` ➡️ `src/hooks/use-callback-ref.ts`
- Move: `src/hooks/use-controllable-state.tsx` ➡️ `src/hooks/use-controllable-state.ts`

**Interfaces:**
- Consumes: None
- Produces: Standardized `.ts` pure hook files in `src/hooks/`

- [ ] **Step 1: Move files using git mv**
```bash
git mv src/hooks/use-mobile.tsx src/hooks/use-mobile.ts
git mv src/hooks/use-debounce.tsx src/hooks/use-debounce.ts
git mv src/hooks/use-callback-ref.tsx src/hooks/use-callback-ref.ts
git mv src/hooks/use-controllable-state.tsx src/hooks/use-controllable-state.ts
```

- [ ] **Step 2: Commit hook renames**
```bash
git add src/hooks/
git commit -m "refactor(hooks): standardize pure hook extensions from .tsx to .ts"
```

---

### Task 4: Full Verification Suite

**Files:**
- None (Verification only)

**Interfaces:**
- Consumes: Entire codebase
- Produces: Green test and build status

- [ ] **Step 1: Run unit test suite**
Run: `bun test`
Expected: PASS (16 tests across all files).

- [ ] **Step 2: Run multi-tenant production build**
Run: `APP_TENANT=binance bun run build`
Expected: Build succeeds with 0 TypeScript / bundling errors.
