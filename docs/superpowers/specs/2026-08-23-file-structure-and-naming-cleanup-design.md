# Design Specification: Source File Naming & Location Standardization

**Date:** 2026-08-23
**Status:** Approved
**Topic:** Renaming genericProxy to kebab-case, Relocating UserAvatarProfile to Layout, and Standardizing Hook File Extensions

---

## 1. Problem Statement & Motivation

During a systematic audit of the `src/` codebase, three structural inconsistencies were identified:
1. **Naming Casing Inconsistency:** `src/lib/gateway/genericProxy.ts` is the only file in `src/lib/` using camelCase, while the rest of the project strictly adheres to kebab-case.
2. **Misplaced Layout Component:** `src/components/user-avatar-profile.tsx` is located at the `src/components/` root level, although it is a specialized layout component only consumed by `app-sidebar.tsx` and `user-nav.tsx`.
3. **Improper File Extensions in Hooks:** Several pure hooks in `src/hooks/` (`use-mobile.tsx`, `use-debounce.tsx`, `use-callback-ref.tsx`, `use-controllable-state.tsx`) use the `.tsx` extension despite containing zero JSX elements.

Standardizing these files improves project maintainability, directory cleanliness, and consistency with TypeScript/Next.js best practices.

---

## 2. Target File Operations

### A. Rename `genericProxy.ts` to Kebab-Case
- **Move:** `src/lib/gateway/genericProxy.ts` ➡️ `src/lib/gateway/generic-proxy.ts`
- **Update Imports:**
  - `src/app/api/[...path]/route.ts`
  - `src/app/api/affiliate/[...path]/route.ts`
  - `src/app/api/analytics/[...path]/route.ts`
  - `src/app/api/auth/[...path]/route.ts`
  - `src/app/api/broker/[...path]/route.ts`
  - `src/app/api/notifications/[...path]/route.ts`
  - `docs/api-architecture.md`

### B. Relocate Layout Component
- **Move:** `src/components/user-avatar-profile.tsx` ➡️ `src/components/layout/user-avatar-profile.tsx`
- **Update Imports:**
  - `src/components/layout/app-sidebar.tsx`
  - `src/components/layout/user-nav.tsx`

### C. Standardize Hook File Extensions (`.tsx` ➡️ `.ts`)
- **Move:** `src/hooks/use-mobile.tsx` ➡️ `src/hooks/use-mobile.ts`
- **Move:** `src/hooks/use-debounce.tsx` ➡️ `src/hooks/use-debounce.ts`
- **Move:** `src/hooks/use-callback-ref.tsx` ➡️ `src/hooks/use-callback-ref.ts`
- **Move:** `src/hooks/use-controllable-state.tsx` ➡️ `src/hooks/use-controllable-state.ts`

---

## 3. Verification & Testing Criteria

1. **Unit Tests:** `bun test` passes with zero regressions.
2. **Build Validation:** `APP_TENANT=binance bun run build` compiles with zero TypeScript errors or broken imports.
3. **No Broken Imports:** Grep across `src/` confirms zero unresolved references to old file paths.
