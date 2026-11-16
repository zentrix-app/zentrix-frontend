# Task Plan: i18n Full Scan & Standardization

## Objective
Refactor and internationalize all hardcoded user-facing strings across `src/features/`, `src/app/`, and `src/config/` using `next-intl`. Ensure 100% key parity between `src/locales/vi.json` and `src/locales/en.json`, use ICU interpolation for dynamic values, and implement `generateMetadata` for Next.js App Router pages.

## Tasks Breakdown

- [x] **Task 1: Dictionaries Extension**
  - Add comprehensive namespaces to `src/locales/vi.json` and `src/locales/en.json` (auth, exchange, wallet, settings, notifications, offline, errors).
  - Verify key parity (0 missing keys between vi and en).

- [x] **Task 2: Auth Module & API Route Refactoring**
  - `src/features/auth/components/login-form.tsx`
  - `src/features/auth/components/register-form.tsx`
  - `src/app/auth/sign-in/page.tsx` & `src/app/auth/sign-up/page.tsx` (generateMetadata)
  - `src/app/api/auth/[...path]/route.ts` (error codes / translation keys)

- [x] **Task 3: Exchange Manager Module Refactoring**
  - `src/features/exchange-manager/components/transaction-table.tsx`
  - `src/features/exchange-manager/components/affiliate-tree-directory.tsx`
  - `src/features/exchange-manager/components/left-metrics.tsx`
  - `src/features/exchange-manager/components/tier-parent-view.tsx`
  - `src/app/dashboard/exchange-manager/exchange-client.tsx`
  - `src/app/dashboard/exchange-manager/page.tsx` (generateMetadata)

- [x] **Task 4: Wallet & Payout Module Refactoring**
  - `src/features/wallet/components/withdrawal-modal.tsx`
  - `src/features/wallet/components/add-payout-wallet-modal.tsx`
  - `src/features/wallet/schemas/index.ts`
  - `src/features/payout/components/payout-status-badge.tsx`
  - `src/features/payout/components/tx-hash-link.tsx`

- [x] **Task 5: Settings, Notifications & Offline Refactoring**
  - `src/app/dashboard/setting/components/email-security-section.tsx`
  - `src/app/dashboard/setting/components/payout-wallet-section.tsx`
  - `src/app/dashboard/setting/components/quick-withdrawal-section.tsx`
  - `src/app/dashboard/setting/components/withdrawal-history-section.tsx`
  - `src/app/dashboard/setting/setting-client.tsx`
  - `src/app/dashboard/setting/page.tsx` (generateMetadata)
  - `src/features/notifications/components/notification-center.tsx` & `store.ts`
  - `src/app/offline/page.tsx`
  - `src/config/nav-config.ts`

- [x] **Task 6: Verification & Quality Gate**
  - Re-run python audit script to verify 0 hardcode remaining.
  - Run `bun run typecheck` to verify no type regressions.
  - Run `bun run lint` and `bun test`.
