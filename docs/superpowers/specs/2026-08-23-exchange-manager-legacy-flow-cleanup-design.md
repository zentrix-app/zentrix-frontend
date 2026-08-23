# Design Specification: Clean White-Label Exchange Manager Purge

**Date:** 2026-08-23
**Status:** Approved
**Topic:** Purging Legacy Multi-Exchange Selector, Link Exchange Modal, and Banner Flows

---

## 1. Problem Statement & Motivation

In the initial prototype phase, the system supported multiple exchanges within a single tenant view, using components like `ExchangeSelector`, `ExchangeCards`, `ExchangeDetailHeader` (with "Quay lại danh sách sàn"), and a manual exchange account linking flow (`LinkExchangeBanner`, `LinkExchangeModal`, `isLinked` checks).

Following the architectural cutover to **Independent Multi-Tenant White-Labeling**:
- Each tenant build (`APP_TENANT=<id>`) is strictly bound to **one single broker/exchange**.
- Users authenticate directly into their specific tenant portal.
- All manual exchange selection, multi-broker cards, and "Link Exchange" (Liên kết sàn) banners/modals are obsolete dead code that cause confusion.

---

## 2. Scope & Target Changes

### A. Dead Components Deletion (Hard Delete)
Remove the following obsolete components:
1. `src/features/exchange-manager/components/exchange-selector.tsx`
2. `src/features/exchange-manager/components/exchange-cards.tsx`
3. `src/features/exchange-manager/components/link-exchange-banner.tsx`
4. `src/features/exchange-manager/components/link-exchange-modal.tsx`
5. `src/features/exchange-manager/components/exchange-detail-header.tsx`

### B. Redesign `src/app/dashboard/exchange-manager/page.tsx`
- Eliminate `isModalOpen`, `isLinked`, `LinkExchangeBanner`, `LinkExchangeModal`, and the "Liên kết sàn" button.
- Directly render `PageContainer` with:
  - `pageTitle`: Tenant exchange name (`tenant.exchange.name`).
  - `pageDescription`: Subtitle explaining affiliate and rebate management.
  - `pageHeaderAction`: Badge showing logged-in user tier (`ĐẠI LÝ: F0 / F1 / F2`).
- Directly render `<ExchangeDetailContent />` with no intermediate loading checks or linking banners.

### C. Simplify Auth User Model (`src/lib/auth/types.ts`)
- Remove `LinkedExchangeDetail` interface and `linkedExchanges` record from `AuthUser`.
- `AuthUser` directly contains:
  - `id: string`
  - `email?: string`
  - `name?: string`
  - `imageUrl?: string`
  - `tier: 'F0' | 'F1' | 'F2'`
  - `referralCode?: string`
- `mapClerkUserToAuthUser()` reads `tier` and `referralCode` directly from `publicMetadata`.

### D. Documentation Alignment
- Ensure `docs/spec.md` and `docs/auth-setup.md` reflect the clean white-label exchange manager without `LinkExchangeBanner`.

---

## 3. Architecture & Data Flow

```mermaid
graph TD
    A[User Enters /dashboard/exchange-manager] --> B[useCurrentTenant Hook]
    A --> C[useAppUser Hook]
    B --> D[Extract tenant.exchange.id & name]
    C --> E[Extract tier & referralCode]
    D & E --> F[Direct Render: ExchangeDetailContent]
    F --> G[TierParentView (F0/F1) or TierChildrenView (F2)]
```

---

## 4. Verification & Testing Criteria

1. **Unit Tests:** `bun test` passes with zero regressions.
2. **Build Validation:** `bun run build` and `APP_TENANT=binance bun run build` compile with zero TypeScript errors or broken imports.
3. **Dead Code Audit:** No references to `LinkExchangeBanner`, `LinkExchangeModal`, `ExchangeSelector`, or `ExchangeCards` remain in active codebase.
