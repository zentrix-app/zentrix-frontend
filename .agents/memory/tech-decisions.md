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

## Architecture Refactoring Decisions (2026-11-21)
- **i18n Domain Namespaces (Option A):** Eliminate root `en.json`/`vi.json` duplication. Standardize strictly on domain namespaces in `src/locales/{locale}/<domain>.json` (`common`, `auth`, `portal`, `network`, `trade`, `walletCenter`, `notificationsCenter`, `settingsCenter`). Parameterize tenant/exchange branding (`{brandName}`, `{exchangeName}`) instead of hardcoding broker names in translations.
- **Centralized Tenant & Exchange Registry (Option A):** Single source of truth for all supported tenants/exchanges in `src/config/tenants.config.ts` (defining metadata, logos, auth requirement, primary colors, and chart color palettes). Eliminate scattered hardcoded exchange colors and mock strings across charts and constants. Access via `useTenant()` hook and `getTenant()` helper.
- **Pragmatic Flat Feature Structure (Option A):** Flatten deep nesting in `src/features/<feature>/` by eliminating single-file subfolders (`schemas/`, `utils/`, `constants/`, `store/`, `data/`). Consolidate to maximum 2 levels: `components/` (UI), `types.ts`, `service.ts`, `queries.ts`, `mock.ts`, `constants.ts`, and `index.ts`.
- **Developer Tooling & Scripts Standardization (Option A):** Organized `scripts/` into 4 cohesive tool groups: Tenant Ops (`tenant-cli.ts` with `list`, `create`, `env`, `validate`), Asset Ops (`generate-pwa-icons.ts` with tenant color awareness + `capture-screenshots.ts`), i18n Guard (`scripts/i18n-check.ts` checking key parity across 14 namespaces), and one-shot Pre-flight Verification (`bun run verify`).
