---
type: project
created: 2026-07-18
updated: 2026-11-22
---

# Technical Decisions

## Dark & Light Theme Architecture with Circular Ripple (Updated 2027-01-01)
- **Default theme:** Dark for everyone without a saved choice (the user's decision; light was the default for a few hours on 2027-01-01); the OS setting is ignored on purpose. Saved light choices are kept. Change it in `DEFAULT_THEME` (`src/hooks/theme-core.ts`), together with `statusBarStyle` in `src/app/layout.tsx`, the `public/sw.js` cache name and the PWA screenshots.
- **Baseline Architecture:** Dark mode remains the native `:root` baseline. Light mode tokens are scoped to `[data-theme='light']` in `src/styles/theme.css` and `src/styles/zentrix.css`.
- **Zero-FOUC Guarantee:** Pre-paint inline script in `src/app/layout.tsx` applies the theme saved in `localStorage['zentrix-theme']` over the server-rendered default before the browser paints.
- **Circular Ripple Transition:** Driven by W3C View Transitions API (`document.startViewTransition`) with dynamic radial `clip-path: circle(...)` expanding from click `(x, y)` coordinates at 450ms cubic-bezier.
- **Accessibility & Fallback:** Respects `prefers-reduced-motion` and unsupported browsers with instant theme switching.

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

## Auth Screens (2026-12-31)
- One left-aligned message, one button and one hint over an oversized Z (`public/assets/mark.svg`; muted brand green on dark because gray looked washed out, gray on light) in `AuthShell`, mounted in `src/app/auth/layout.tsx` (chosen from mockups 2027-01-01). The user rejected the split layout with a product panel as cluttered, and the bare centered column as uglier than the original.
- Auth pages are exactly one screen tall (`h-svh`); the Z shrinks before the button is ever pushed below the fold. Do not pin the button to the bottom edge: browser bars hide it.
- The title must not repeat the button ("Đăng nhập").
- For visual feedback, show rendered mockups to choose from instead of describing options in words.
- One entry point: joining and signing in are the same SSO step, so `/auth/sign-up` only redirects to `/auth/sign-in`.
- The callback error page retries SSO in place and keeps the page first asked for.
- SSO buttons name the exchange (`useExchangeName`), never the Zentrix brand; SSO failures stay inline until the next try.

## Mobile UI (2026-12-25)
- F2 traders are the primary mobile audience; navigation below 900px is a bottom tab bar (not a drawer).
- Phase 1 covers shell, safe areas, trade/withdrawal cards, filter sheet, dialog sheets and 16px inputs. Phase 2 covers 44px touch targets (`TOUCH_TARGET`), Exchange Manager list → detail, and PWA screenshots from a fixture backend.
