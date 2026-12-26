# AGENTS.md

## Notes for AI Agents

1. **Always use `cn()` for className merging** - never concatenate strings manually.
2. **Respect the feature-based structure** - put new feature code in `src/features/`.
3. **Server components by default** - only add `'use client'` when using browser APIs or React hooks.
4. **Type safety first** - avoid `any`, prefer explicit types.
5. **Icons** - NEVER import icons directly from `@tabler/icons-react` or any other icon package. Use `Icons` from `@/components/icons`.
6. **Page headers** - Always use `PageContainer` props (`pageTitle`, `pageDescription`, `pageHeaderAction`).
7. **Forms** - Use TanStack Form via `useAppForm` from `@/components/ui/tanstack-form`.
8. **Data layer** - Always go through the service layer: `types.ts` → `service.ts` → `queries.ts`.
9. **Next.js 16 Proxy** - Always use `src/proxy.ts` for route protection & middleware logic. Do NOT create `middleware.ts`.
10. **Clean Code & Constant Extraction** - Always refactor code to be clean, concise, and self-documenting. Extract all magic numbers, strings, and config options into named constants (`SCREAMING_SNAKE_CASE` or `as const`).
11. **Split Small Files & Optimize Bundle** - Keep files small and modular (< 150–200 lines). Break down large components into sub-components and hooks. Optimize bundle size with dynamic imports for heavy components.
12. **Maximize Common UI Reuse** - Check and reuse common UI components from `@/components/ui/` and `@/components/layout/` first. Do NOT duplicate or build custom common UI primitives that already exist.
13. **Prefer `Map` & Key-Value Lookup over If/Else** - Prioritize `Map` or structured object dictionaries (`Record<Key, Value>`) whenever possible for lookups, status configurations, and conditional rendering instead of linear searches (`Array.find()`), verbose `switch`, or nested `if/else`.
14. **100% Tailwind CSS (No Custom CSS Classes)** - Style exclusively using Tailwind utility classes. Do not create custom CSS classes (no `.my-custom-class`). The only exception is complex custom animations that are difficult to setup via Tailwind utilities.
15. **Prefer `enum` over plain union types** - Always prioritize TypeScript `enum` instead of plain string/type unions for fixed domain models, statuses, event types, roles, and categories (e.g., `enum TradeStatus`, `enum PayoutStatus`, `enum UserTier`).
16. **Pull requests** - Before opening or editing a PR, read and follow `.agents/skills/create-pr/SKILL.md`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
