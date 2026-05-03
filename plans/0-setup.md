# Frontend Setup Plan - Zustrix CRM

## Overview

Xây dựng frontend architecture cho zentrix-crm đảm bảo separation of concerns - tách riêng business logic khỏi UI. Mục tiêu: dễ bảo trì, test, và mở rộng.

## Stack

| Technology | Choice | Reason |
|------------|--------|--------|
| Framework | Next.js 16 (App Router) | Server components, file-based routing |
| Auth | Clerk | Managed auth, pre-built components, web3/wallet support |
| State | Zustand | Simple, minimal, performant |
| API | Native Fetch | No extra dependencies |
| Styling | Tailwind CSS | Utility-first, consistent design |

## Project Structure

```
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth group (no sidebar)
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   └── layout.tsx
│   ├── (dashboard)/              # Dashboard group (with sidebar)
│   │   ├── layout.tsx
│   │   ├── page.tsx              # Dashboard home
│   │   ├── referrals/page.tsx
│   │   ├── balances/page.tsx
│   │   └── settings/page.tsx
│   ├── not-found.tsx             # Root 404
│   ├── loading.tsx              # Root loading skeleton
│   └── layout.tsx               # Root layout
├── components/
│   ├── ui/                      # Base UI primitives
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   └── skeleton.tsx
│   ├── forms/                   # Form components
│   │   ├── login-form.tsx
│   │   └── register-form.tsx
│   └── dashboard/               # Dashboard-specific UI
│       ├── sidebar.tsx
│       ├── header.tsx
│       ├── stats-card.tsx
│       └── data-table.tsx
├── lib/
│   ├── services/                # API services
│   │   ├── auth-service.ts
│   │   ├── user-service.ts
│   │   └── rebate-service.ts
│   ├── hooks/                   # Custom React hooks
│   │   ├── use-auth.ts
│   │   ├── use-rebates.ts
│   │   └── use-dashboard-stats.ts
│   ├── stores/                  # Zustand stores
│   │   ├── auth-store.ts
│   │   └── ui-store.ts
│   └── utils/                   # Utilities
│       ├── format-currency.ts
│       └── date-utils.ts
└── types/                       # TypeScript types
    ├── auth.ts
    ├── user.ts
    └── rebate.ts
```

## Layer Responsibilities

| Layer | Responsibility | Dependencies |
|-------|----------------|--------------|
| `components/ui` | Pure UI, no business logic. Receives props, renders | Tailwind, React |
| `components/forms` | Form state & validation. Delegates to services | UI components, service types |
| `lib/services` | API calls, data transformation. No React | Fetch, types |
| `lib/hooks` | React logic, state coordination. Uses services & stores | Services, stores |
| `lib/stores` | Global client state. No UI logic | zustand |

## Pages

### Auth Pages - `/(auth)/`
- `/login` - Login form
- `/register` - Registration form

### Dashboard Pages - `/(dashboard)/`
- `/` - Dashboard home with stats overview
- `/referrals` - F0/F1/F2 referral management
- `/balances` - Balance history & withdrawal
- `/settings` - User settings

### Root Pages
- `/not-found` - 404 page
- `/loading` - Global loading skeleton

## Implementation Status

| Step | Task | Status |
|------|------|--------|
| 1 | TypeScript types (auth, user, rebate) | ✅ Done |
| 2 | lib/services (auth-service, user-service, rebate-service) | ✅ Done |
| 3 | lib/hooks (useAuth, useRebates, useDashboardStats) | ✅ Done |
| 4 | lib/stores (auth-store, ui-store) | ✅ Done |
| 5 | components/ui (button, input, card, badge, skeleton) | ✅ Done |
| 6 | components/forms (login-form, register-form) | ✅ Done |
| 7 | components/dashboard (sidebar, header, stats-card, data-table) | ✅ Done |
| 8 | pages & layouts (auth, dashboard, not-found, loading) | ✅ Done |
| 9 | Clerk integration | ⏳ Pending |

## Clerk Setup

1. Install: `bun add @clerk/nextjs`
2. Add env vars:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
3. Wrap app with `<ClerkProvider>` in root layout
4. Create `src/middleware.ts` for route protection
5. Use `useAuth()` hook for auth state

## Verification

1. `bun run dev` - App builds and starts
2. Navigate to `/login` - Auth page renders
3. Navigate to `/dashboard` - Dashboard with sidebar
4. Browser console - No errors
5. `bun run lint` - No lint errors