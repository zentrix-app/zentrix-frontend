# Dashboard Skeleton Redesign Plan

> Goal: Implement pixel-accurate, anti-CLS skeletons for all Zentrix dashboard pages and core elements.

## Tasks
- [x] Task 1: Refactor `@/components/ui/skeleton` with Zentrix design tokens (`bg-z-surface2/80`) and variant support (`line`, `card`, `circle`) → Verify: `bun typecheck` passes.
- [x] Task 2: Enhance `PageContainer` shell with `PageShellSkeleton` matching outer padding, fixed min-height header, and custom skeleton support → Verify: No header flicker when switching loading state.
- [x] Task 3: Create `src/app/dashboard/overview/loading.tsx` matching `HomeView` 12-col grid → Verify: Navigate to `/dashboard/overview` shows exact card silhouettes.
- [x] Task 4: Create `src/app/dashboard/trades/loading.tsx` and `[ticket]/loading.tsx` matching `TradeDetailView` → Verify: Ticket view transitions smoothly.
- [x] Task 5: Create `src/app/dashboard/wallet/loading.tsx` matching `WalletView` 2-column balance/form and history → Verify: No layout collapse during client query fetches.
- [x] Task 6: Create `src/app/dashboard/network/loading.tsx` matching `NetworkOverviewPage` stats and tree → Verify: Tree placeholder maintains full height.
- [x] Task 7: Create `src/app/dashboard/notifications/loading.tsx` matching `NotificationsView` 8/4 split → Verify: Notification rows hold dimensions.
- [x] Task 8: Refactor `src/app/dashboard/setting/loading.tsx` to fix column mismatch (replace 5/7 with 8/4 grid) and update `exchange-manager/loading.tsx` → Verify: Eliminates layout jump on settings route.
- [x] Task 9: Run typecheck, lint, and test suite across project → Verify: `bun typecheck && bun lint && bun test` all pass (180/180 tests passing).

## Done When
- [x] All 6 dashboard routes have 1:1 dimension-matched `loading.tsx` files.
- [x] Setting page layout shift is eliminated.
- [x] Zero lint/type errors.
