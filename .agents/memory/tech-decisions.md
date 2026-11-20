---
type: project
created: 2026-07-18
updated: 2026-11-20
---

# Technical Decisions

## Permanent Dark Mode Architecture
- **Theme Baseline:** Removed `next-themes` and theme switching toggle components. Dark mode design tokens are promoted directly to `:root`.
- **Native Dark Baseline:** `:root` serves as the native dark baseline with `color-scheme: dark;` on `<html>` without requiring any theme class.
- **Tailwind Selectors:** Eliminated `.dark` class selector and `dark:` Tailwind variants across the codebase.

## Runtime, Tooling & Infrastructure Stack
- **Package Manager:** Bun (`bun@1.4.4`). All scripts and package management run via `bun run` / `bun test`.
- **Framework & React:** Next.js 16 (App Router) with React 19 (`react@19.2.4`, `@types/react@19.2.14`).
- **Deployment Platform:** Cloudflare Workers/Pages via `@opennextjs/cloudflare` and `wrangler`.
- **Linter & Formatter:** Oxlint (`oxlint`) and Oxfmt (`oxfmt`) for ultra-fast linting and code formatting instead of ESLint/Prettier.
- **Form & State Management:** TanStack Form (`@tanstack/react-form`), TanStack Table, TanStack Query, and Zustand for global client state.
