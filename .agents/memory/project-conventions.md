---
type: project
created: 2026-05-25
updated: 2026-11-20
---

# Project Conventions

## Git Workflow
- Always create a new dedicated branch for major code changes.
- Branch name format should follow: `feature/[task-slug]` or `fix/[bug-slug]`.

## Architecture & Code Standards (Zentrix Frontend)
- **Directory Structure:** Respect feature-based structure; put all feature domain code in `src/features/`.
- **Server Components First:** Server Components by default; only add `'use client'` when using browser APIs or React hooks.
- **Routing & Proxy:** Next.js 16 proxy pattern — use `src/proxy.ts` for route protection and middleware logic. Never create `middleware.ts`.
- **Styling Standards:** 100% Tailwind CSS utility classes. Do not create custom CSS classes (no `.my-custom-class`). Always use `cn()` for merging class names.
- **Centralized Icons:** Never import directly from `@tabler/icons-react` or other icon libraries. Always import `Icons` from `@/components/icons`.
- **Component Reuse & Headers:** Check and reuse existing primitives from `@/components/ui/` and `@/components/layout/`. Page headers must use `PageContainer` props (`pageTitle`, `pageDescription`, `pageHeaderAction`).
- **Form Management:** Use TanStack Form via `useAppForm` from `@/components/ui/tanstack-form`.
- **Data Flow Pattern:** Always go through the service layer: `types.ts` → `service.ts` → `queries.ts` (TanStack Query).
- **Code Cleanliness:**
  - Keep files small and modular (< 150–200 lines); split into sub-components and hooks.
  - Extract magic numbers, strings, and config options into constants (`SCREAMING_SNAKE_CASE` or `as const`).
  - Prioritize `Map` or structured key-value dictionaries (`Record<Key, Value>`) whenever possible over linear searches (`Array.find()`), nested `if/else`, or verbose `switch` statements.
  - Prioritize TypeScript `enum` over plain union/string types for fixed domain constants, statuses, event types, and categories.
  - Strict type safety — avoid `any`, prefer explicit TypeScript types.
