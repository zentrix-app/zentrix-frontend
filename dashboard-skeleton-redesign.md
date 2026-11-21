# Dashboard Skeleton Redesign Plan

> Goal: Implement pixel-accurate, anti-CLS skeletons for all Zentrix dashboard pages and core elements.

## Tasks
- [ ] Task 1: Refactor `@/components/ui/skeleton` with Zentrix design tokens (`bg-z-surface2`) and smooth shimmer animation → Verify: `bun typecheck` passes.
- [ ] Task 2: Enhance `PageContainer` shell with fixed min-height header and custom skeleton support → Verify: No header flicker when switching loading state.
- [ ] Task 3: Create `src/app/dashboard/overview/loading.tsx` matching `HomeView` 12-col grid → Verify: Navigate to `/dashboard/overview` shows exact card silhouettes.
- [ ] Task 4: Create `src/app/dashboard/trades/loading.tsx` and `[ticket]/loading.tsx` matching `TradeDetailView` → Verify: Ticket view transitions smoothly.
- [ ] Task 5: Create `src/app/dashboard/wallet/loading.tsx` matching `WalletView` 2-column balance/form and history → Verify: No layout collapse during client query fetches.
- [ ] Task 6: Create `src/app/dashboard/network/loading.tsx` matching `NetworkOverviewPage` stats and tree → Verify: Tree placeholder maintains full height.
- [ ] Task 7: Create `src/app/dashboard/notifications/loading.tsx` matching `NotificationsView` 8/4 split → Verify: Notification rows hold dimensions.
- [ ] Task 8: Refactor `src/app/dashboard/setting/loading.tsx` to fix column mismatch (replace 5/7 with 8/4 grid) → Verify: Eliminates layout jump on settings route.
- [ ] Task 9: Run typecheck, lint, and test suite across project → Verify: `bun typecheck && bun lint && bun test` all pass.

## Done When
- [ ] All 6 dashboard routes have 1:1 dimension-matched `loading.tsx` files.
- [ ] Setting page layout shift is eliminated.
- [ ] Zero lint/type errors.
