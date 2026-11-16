# AGENTS.md - AI Coding Agent Reference

This file provides essential information for AI coding agents working on this project. It contains project-specific details, conventions, and guidelines that complement the README.

---

## Project Overview

**Zentrix Admin Dashboard** is a production-ready admin dashboard template built with:

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript 5.7
- **Styling**: Tailwind CSS v4
- **UI Components**: shadcn/ui (New York style)
- **Authentication**: Native Go Auth (JWT/Cookies via BFF)
- **Internationalization**: `next-intl` (Vietnamese default, English)
- **Error Tracking**: Sentry
- **Charts**: Recharts
- **Containerization**: Docker (Node.js & Bun Dockerfiles)
- **Package Manager**: Bun

The project follows a feature-based folder structure designed for scalability in SaaS applications, internal tools, and admin panels.

---

## Technology Stack Details

### Core Framework & Runtime

- Next.js 16.2.1 with App Router (Turbopack)
- React 19.2.4
- TypeScript 5.7.2 with strict mode enabled

### Internationalization (i18n)

- `next-intl` v4 for multi-language support (Vietnamese `vi` default, English `en`)
- Cookie-based locale resolution (`NEXT_LOCALE`) without route prefixing
- Translation dictionaries at `src/locales/vi.json` and `src/locales/en.json`
- Next.js 16 `src/proxy.ts` integration combining native auth cookies (`zentrix_access_token`) and locale resolution

### Styling & UI

- Tailwind CSS v4 (using `@import 'tailwindcss'` syntax)
- PostCSS with `@tailwindcss/postcss` plugin
- shadcn/ui component library (Radix UI primitives)
- CSS custom properties for theming (OKLCH color format)

### State Management

- Zustand 5.x for local UI state (notifications)
- Nuqs for URL search params state management
- TanStack Form + Zod for form handling (via `useAppForm` hook)

### Data Fetching & Caching

- TanStack React Query for data fetching, caching, and mutations
- Server-side prefetching with `HydrationBoundary` + `dehydrate`
- Client-side `useQuery` + nuqs `shallow: true` for tables (no RSC round-trips on pagination/filter)
- `useMutation` + `invalidateQueries` for form submissions
- Query client singleton in `src/lib/query-client.ts`

### Authentication & Authorization

- Native Auth using backend-for-frontend (BFF) route handlers.
- Client-side RBAC for navigation visibility.

### Data & APIs

- TanStack Table for data tables
- TanStack React Query for data fetching and mutations
- Recharts for analytics/charts
- Service layer per feature (`api/types.ts` → `api/service.ts` → `api/queries.ts`)
- Route handlers at `src/app/api/` (for Route Handler or BFF patterns)
- API client utility in `src/lib/api-client.ts`

### Development Tools

- ESLint 8.x with Next.js core-web-vitals config
- Prettier 3.x with prettier-plugin-tailwindcss
- Husky for git hooks
- lint-staged for pre-commit formatting

---

## Project Structure

```
/src
├── app/                    # Next.js App Router
│   ├── auth/              # Authentication routes (sign-in, sign-up)
│   ├── dashboard/         # Dashboard routes
│   │   ├── overview/      # Dashboard analytics overview
│   │   ├── exchange-manager/# Exchange manager module
│   │   └── setting/       # System settings page
│   ├── api/               # API route handlers
│   ├── layout.tsx         # Root layout with providers
│   ├── page.tsx           # Landing redirect page
│   ├── global-error.tsx   # Sentry-integrated error boundary
│   └── not-found.tsx      # 404 page
│
├── components/
│   ├── ui/                # shadcn/ui components
│   ├── layout/            # Layout components (sidebar, header, language-switcher, etc.)
│   ├── forms/             # Form field wrappers
│   ├── themes/            # Theme system components
│   ├── kbar/              # Command+K search bar
│   ├── icons.tsx          # Icon registry
│   └── ...
│
├── features/              # Feature-based modules
│   ├── auth/              # Authentication components
│   ├── exchange-manager/  # Exchange management feature
│   ├── notifications/     # Notification center & store
│   └── overview/          # Dashboard analytics components
│
├── i18n/                  # i18n configuration (config.ts, request.ts)
├── locales/               # Translation dictionaries (vi.json, en.json)
├── proxy.ts               # Next.js 16 proxy (Native auth + i18n cookie resolution)
│
├── config/                # Configuration files
│   ├── nav-config.ts      # Navigation with RBAC & i18n keys
│   └── ...
│
├── hooks/                 # Custom React hooks
│   ├── use-nav.ts         # RBAC navigation filtering
│   ├── use-data-table.ts  # Data table state
│   └── ...
│
├── lib/                   # Utility functions
│   ├── utils.ts           # cn() and formatters
│   ├── searchparams.ts    # Search param utilities
│   └── ...
│
├── types/                 # TypeScript type definitions
│   └── index.ts           # Core types (NavItem, etc.)
│
└── styles/                # Global styles
    ├── globals.css        # Tailwind imports + view transitions
    ├── theme.css          # Theme imports
    └── themes/            # Individual theme files

Dockerfile                 # Node.js production Dockerfile
Dockerfile.bun             # Bun production Dockerfile
.dockerignore              # Docker build exclusions
```

---

## Build & Development Commands

```bash
# Install dependencies
bun install

# Development server
bun run dev          # Starts at http://localhost:3000

# Build for production
bun run build

# Start production server
bun run start

# Linting & Quality
bun run lint         # Run oxlint
bun run lint:strict  # Run oxlint denying warnings
bun run lint:fix     # Fix lint issues and format
bun run typecheck    # Check TypeScript types (tsc --noEmit)
bun test             # Run unit test suite

# Formatting
bun run format       # Format with oxfmt (src, tests)
bun run format:check # Check formatting
```

---

## Code Style Guidelines

### TypeScript

- Strict mode enabled
- Use explicit return types for public functions
- Prefer interface over type for object definitions
- Use `@/*` alias for imports from src

### Component Conventions

- Use function declarations for components: `function ComponentName() {}`
- Props interface named `{ComponentName}Props`
- shadcn/ui components use `cn()` utility for class merging
- Server components by default, `'use client'` only when needed

---

## Navigation & RBAC System

Navigation is organized into groups in `src/config/nav-config.ts`.
Filter navigation using `useFilteredNavGroups()` in `src/hooks/use-nav.ts`.

---

## Data Fetching & Service Layer

Each feature has a three-file API layer:

```
src/features/<name>/api/
  types.ts      ← Type contract
  service.ts    ← Data access functions
  queries.ts    ← React Query options + query key factories
```

---

## Icon System

All icons come from a single source: `src/components/icons.tsx`.
Always import `Icons` from `@/components/icons`. Never import directly from `@tabler/icons-react`.

---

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
