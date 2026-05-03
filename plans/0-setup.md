# Frontend Setup Plan - Zentrix CRM

## Overview

Xây dựng frontend architecture cho zentrix-crm đảm bảo separation of concerns - tách riêng business logic khỏi UI. Mục tiêu: dễ bảo trì, test, và mở rộng.

## Stack

| Technology | Choice | Reason |
|------------|--------|--------|
| Framework | Next.js 16 (App Router) | Server components, file-based routing |
| Auth | Clerk | Managed auth, pre-built components, Google OAuth only |
| State | Zustand | Simple, minimal, performant |
| API | Native Fetch | No extra dependencies |
| Styling | Tailwind CSS v4 | Utility-first, dark theme design system |

## Project Structure

```
app/                          # Next.js App Router
├── (auth)/                   # Auth group (no sidebar)
│   ├── login/page.tsx        # Clerk SignIn component
│   ├── register/page.tsx     # Clerk SignUp component
│   └── layout.tsx            # Auth layout with dark theme
├── (dashboard)/              # Dashboard group (with sidebar)
│   ├── layout.tsx           # Dashboard layout with dark theme
│   ├── page.tsx             # Dashboard home
│   ├── referrals/page.tsx   # Referral management
│   ├── balances/page.tsx    # Balance & withdrawal
│   └── settings/page.tsx    # User settings
├── not-found.tsx            # Root 404
├── loading.tsx             # Root loading skeleton
└── layout.tsx              # Root layout with ClerkProvider
components/
│   ├── ui/                   # Base UI primitives (dark theme)
│   │   ├── button.tsx        # primary, secondary, outline, ghost, destructive
│   │   ├── input.tsx         # With label & error states
│   │   ├── card.tsx          # Card, CardHeader, CardContent, CardFooter, CardTitle
│   │   ├── badge.tsx         # success, warning, error, info, default
│   │   └── skeleton.tsx      # Loading skeleton
│   └── dashboard/            # Dashboard-specific UI (dark theme)
│       ├── sidebar.tsx       # Navigation sidebar
│       ├── header.tsx        # Top header with user info
│       ├── stats-card.tsx    # Stats display card
│       └── data-table.tsx    # Generic data table
lib/
│   ├── services/             # API services
│   │   ├── auth-service.ts
│   │   ├── user-service.ts
│   │   └── rebate-service.ts
│   ├── hooks/                # Custom React hooks
│   │   ├── use-auth.ts
│   │   ├── use-rebates.ts
│   │   └── use-dashboard-stats.ts
│   ├── stores/               # Zustand stores
│   │   ├── auth-store.ts
│   │   └── ui-store.ts
│   └── utils/                # Utilities
│       ├── format-currency.ts
│       └── date-utils.ts
types/
    ├── auth.ts
    ├── user.ts
    └── rebate.ts
```

## Design System (DESIGN.md Sync)

Dark theme cloud-platform aesthetic synchronized with DESIGN.md:

| Token | Value | Usage |
|-------|-------|-------|
| surface | #09090b | Page background |
| surface-raised | #111113 | Card, sidebar background |
| surface-overlay | #18181b | Hover states, overlays |
| border | #27272a | Borders, dividers |
| border-subtle | #1f1f23 | Subtle dividers |
| text | #fafafa | Primary text |
| text-muted | #a1a1aa | Secondary text |
| text-subtle | #71717a | Tertiary text |
| primary | #0C5CAB | Primary actions |
| primary-hover | #0a4a8a | Primary hover |
| success | #10b981 | Success states |
| warning | #f59e0b | Warning states |
| danger | #ef4444 | Error/danger states |

Typography: IBM Plex Sans, 8pt baseline grid

## Implementation Status

| Component | Status |
|-----------|--------|
| TypeScript types | ✅ Done |
| lib/services | ✅ Done |
| lib/hooks | ✅ Done |
| lib/stores | ✅ Done |
| components/ui | ✅ Done (dark theme) |
| components/dashboard | ✅ Done (dark theme) |
| Auth pages (Clerk) | ✅ Done (Google OAuth) |
| Dashboard pages | ✅ Done (dark theme) |
| Clerk integration | ✅ Done |
| Design system sync | ✅ Done |

## Clerk Setup (Google OAuth Only)

1. Install: `bun add @clerk/nextjs`
2. Add env vars (see `.env.example`):
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
3. Wrap app with `<ClerkProvider>` in root layout
4. Create `middleware.ts` for route protection (public: /login, /register, /sso-callback)
5. Use Clerk's prebuilt `<SignIn>` and `<SignUp>` components

## Verification

1. `bun run dev` - App builds and starts
2. Navigate to `/login` - Clerk Google OAuth renders
3. Navigate to `/` - Dashboard with dark theme sidebar
4. Browser console - No errors
5. `bun run lint` - No lint errors