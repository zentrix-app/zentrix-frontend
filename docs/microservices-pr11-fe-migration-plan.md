# Backend PR #11 Integration & Frontend Migration Plan

> **Source**: [zentrix-backend-go PR #11](https://github.com/zentrix-app/zentrix-backend-go/pull/11) | **Target**: `dev` | **Method**: 5 Atomic PRs

---

## 1. Overview & Context

Backend PR #11 refactors 5 microservices, adds Kafka choreography, and consolidates baseline migration `000001_init.up.sql`:
- **`auth-svc`**: Decomposed repositories, transactional SSO, JWKS endpoint (`/.well-known/jwks.json`), refresh token rotation.
- **`wallet-svc`**: Atomic PostgreSQL balance deltas, withdrawal row-locking, partial unique index `ux_user_wallets_single_default`.
- **`broker-svc`**: Pessimistic account locking, modular CSV statement parser, strict JSON binder.
- **`payout-svc`**: EVM hot wallet signing lock, DB state machine (`REQUESTED` ➔ `BROADCAST` ➔ `CONFIRMED` / `FAILED`), IDOR protection, admin hot-wallet balance & retry endpoints.
- **`notification-svc`**: Multi-channel worker pool (Email/Telegram/Push), Redis idempotency.

---

## 2. PR Roadmap

```mermaid
graph TD
    PR1[PR 1: Cleanup Dead Docs, Code & Lint] --> PR2[PR 2: Core Contracts, Gateway BFF & Services]
    PR2 --> PR3[PR 3: Wallet Balances, EVM Wallets & Withdrawals]
    PR3 --> PR4[PR 4: Payout Tracking & Admin Hot-Wallet UI]
    PR4 --> PR5[PR 5: Kafka Notifications & Session Refresh]
```

| PR | Branch | Scope | Target Files |
|---|---|---|---|
| **PR 1** | `chore/cleanup-dead-docs-and-lint` | Delete dead docs, purge Clerk code remnants, 0 lint warnings | `docs/`, `CLAUDE.md`, `src/lib/services/`, `src/tenants/`, `tests/` |
| **PR 2** | `feat/gateway-wallet-payout-contracts` | Gateway configs, BFF routes, DTOs, service classes | `src/lib/gateway/`, `src/app/api/`, `src/lib/services/` |
| **PR 3** | `feat/wallet-balances-and-withdrawals` | TanStack Query/Form, EVM address validation, bind real data | `src/features/wallet/`, `src/app/dashboard/setting/` |
| **PR 4** | `feat/payout-tracking-and-admin-monitor` | State machine badges, TxHash explorer links, Admin monitor | `src/features/payout/`, `src/app/dashboard/setting/` |
| **PR 5** | `feat/kafka-notifications-and-auth-refresh` | Kafka notification mapping, BFF token refresh rotation | `src/features/notifications/`, `src/app/api/auth/`, `src/proxy.ts` |

---

## 3. Step-by-Step Implementation

### 🟢 PR 1: Purge Obsolete Docs, Dead Code & Lint Fixes

- [ ] **1.1 Purge & Update Docs**
  - Delete `docs/auth-setup.md` (obsolete Clerk guide).
  - Delete `docs/core-go-auth-migration-plan.md` & `docs/core-go-auth-migration-design.md` (completed historical specs).
  - Update `CLAUDE.md`: Remove broken `clerk_setup.md` link; update proxy rule to native Go auth (`zentrix_access_token`).
  - Update `docs/spec.md` & `docs/nav-rbac.md`: Replace Clerk mentions with Native Go Auth (`auth-svc`).
  - Update `docs/api-architecture.md`: Add `wallet-svc` (`/api/v1/wallet`) and `payout-svc` (`/api/v1/payouts`).
- [ ] **1.2 Purge Clerk Code Remnants**
  - Remove `loginWithClerkToken` in `src/lib/services/auth.service.ts`.
  - Update `src/types/tenant.ts` & `src/tenants/*/config.ts`: `provider = 'native'`.
- [ ] **1.3 Fix All 12 Oxlint Warnings**
  - Move `formatCurrency` outside component scope in `left-metrics.tsx` and `setting-client.tsx`.
  - Remove unused `allParentIds` in `affiliate-tree-directory.tsx`.
  - Remove unused `withdrawnTotal`, hoist `truncateHash` in `setting-client.tsx`.
  - Fix `useMemo` dependency array for `user` in `src/hooks/use-nav.ts`.
  - Remove unused imports in `tests/unit/{current-tenant,proxy-middleware,auth-context,auth-core}.test.ts`.
- [ ] **1.4 Verification**: `bun run lint` (0 warnings, 0 errors) & `bun test` (100% pass).

---

### 🟢 PR 2: Core Contracts, Gateway BFF & Service Layer

- [ ] **2.1 Gateway Config**: Add `WALLET` (`/api/v1/wallet`) and `PAYOUT` (`/api/v1/payouts`) to `src/lib/gateway/constants.ts`.
- [ ] **2.2 BFF Routes**:
  - `src/app/api/wallet/[...path]/route.ts`: Forward to `wallet-svc` with `Authorization: Bearer <token>`.
  - `src/app/api/payout/[...path]/route.ts`: Forward to `payout-svc` with `Authorization: Bearer <token>`.
- [ ] **2.3 Type Contracts**:
  - `src/features/wallet/api/types.ts`: `WalletBalanceDto`, `PayoutWalletDto`, `CreatePayoutWalletPayload`, `WithdrawalRequestPayload`, `WithdrawalResponseDto`.
  - `src/features/payout/api/types.ts`: `PayoutStatus`, `PayoutDetailDto`, `HotWalletBalanceDto`.
- [ ] **2.4 Service Classes**: `wallet.service.ts` & `payout.service.ts` extending `BaseService` with smart dev mock fallback.
- [ ] **2.5 Verification**: Unit tests `tests/unit/{wallet,payout}-service.test.ts`.

---

### 🟢 PR 3: Wallet Balances, Default Payout Wallet & Withdrawals

- [ ] **3.1 Query Hooks (`src/features/wallet/api/queries.ts`)**:
  - `useWalletBalances(tenantId, userId)`
  - `usePayoutWallets()`, `useCreatePayoutWallet()`, `useSetDefaultPayoutWallet()`
  - `useWithdrawalsHistory()`, `useCreateWithdrawal()`
- [ ] **3.2 Forms (TanStack Form + Zod)**:
  - `AddPayoutWalletForm`: EVM regex `^0x[a-fA-F0-9]{40}$`, default toggle.
  - `CreateWithdrawalForm`: Min `$10.00`, Max `available_balance`, auto-select default wallet.
- [ ] **3.3 UI Integration**: Refactor `setting-client.tsx` to replace static mock state with live query hooks.
- [ ] **3.4 Verification**: Validation blocks invalid EVM address or amount > available balance; setting default wallet toggles cleanly.

---

### 🟢 PR 4: Payout Tracking UI & Admin Hot-Wallet Monitor

- [ ] **4.1 Status Badges & Explorer Link**:
  - `PayoutStatusBadge`: `REQUESTED` (amber), `BROADCAST` (blue), `CONFIRMED` (green), `FAILED` (red).
  - `TxHashLink`: Formatted `0x1234...abcd` linking to block explorer.
- [ ] **4.2 Admin Hot-Wallet Card**:
  - Display Hot Wallet EVM balance and failed payouts with `[Retry]` action.
  - RBAC guard: Visible only to `admin` / `F0`.
- [ ] **4.3 Verification**: Non-admin IDOR check; status transitions render accurately.

---

### 🟢 PR 5: Kafka Notifications & Session Refresh Hardening

- [ ] **5.1 Notification Mapping**: Map Kafka topics in `src/features/notifications/utils/store.ts` (`rebate_distributed`, `withdrawal_broadcast`, `withdrawal_confirmed`, `withdrawal_failed`).
- [ ] **5.2 Session Refresh Rotation**:
  - Harden `POST /api/auth/refresh` to rotate `zentrix_access_token` and `zentrix_refresh_token` in `httpOnly` cookies.
  - Transparent 401 retry interceptor on client fetch.
- [ ] **5.3 End-to-End Verification**: `bun test` && `bun run lint` && `bun run build`.

---

## 4. Safety & Invariants

- **BFF Fail-Safe**: Standardized 502/503 JSON response when microservices are down.
- **Fail-Closed RBAC**: Default to `F2` least-privilege on unauthenticated / ambiguous roles.
- **EVM Address Regex**: Client-side validation prevents corrupt payload dispatch.
