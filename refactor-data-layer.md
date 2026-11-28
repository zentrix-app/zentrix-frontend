# Plan: Data-layer hardening & AGENTS.md compliance

> Origin: `/brainstorm` review (2026-11-28), "Option B first, then selective C".
> Branch: `refactor/data-layer` (to be cut after the working tree is settled).
> Owner agents: `project-planner` (this plan) → `frontend-specialist` (implementation) → `test-engineer` (coverage).

## Decisions (defaults taken from the recommendation; change here if wrong)

| # | Decision | Choice | Why |
|---|----------|--------|-----|
| D1 | Schema lib | **Zod 4** (already a dependency, used in `auth/schema.ts`, `wallet-center/schema.ts`) | Zero new deps; same lib as forms |
| D2 | Service home | **`src/features/<f>/service.ts`**; `lib/services/base.service.ts` stays as the shared HTTP client | `base.service` is used by all 9 features; it is not a duplicate |
| D3 | Scope, wave 1 | `network`, `trades`, `home`, `wallet-center` (most `any`, most logic) | Highest risk first |
| D4 | Scope, wave 2 | `settings-center`, `exchange-manager`, `notifications`, `overview`, `payout` | After wave 1 pattern is proven |
| D5 | Enums | Convert fixed-domain unions to `enum`; keep `TreeData`/`ActionItem`-style discriminated unions as unions | Rule 15 targets fixed value sets, not shape unions |

## Baseline (measured 2026-11-28)

- `tsc` clean, `oxlint --deny-warnings` clean, 35 unit tests.
- 41 `any` occurrences in `src/`.
- 25+ files over 200 lines; 107/180 `.tsx` are `'use client'`.
- `DESIGN.md` missing (now created).
- Duplicate type `ClawbackReason` in `trades/types.ts` and `home/types.ts`.
- Possible duplicate services: `src/lib/services/payout.service.ts`, `wallet.service.ts` vs `features/payout`, `features/wallet-center`.

## Phases

### Phase 0: Prep (blocking)
- [ ] 0.1 Settle the current uncommitted auth/sign-up work (commit or stash by the owner).
- [ ] 0.2 Cut `refactor/data-layer` from the settled branch.
- [ ] 0.3 Verify what `lib/services/payout.service.ts` and `wallet.service.ts` are and who imports them.
- [ ] 0.4 Run `bun run verify` and record the baseline (it also runs knip).

### Phase 1: Shared foundations
- [ ] 1.1 `src/lib/services/parse.ts`: `parseResponse(schema, data, context)` that throws a typed `ApiError` on mismatch.
- [ ] 1.2 `src/domain/` for cross-feature enums and types (start with `ClawbackReason`, role/tier, `ViewPersona` if shared).
- [ ] 1.3 Named constants for query timings (`STALE_TIME_*`) in `src/lib/query-client.ts` or `src/config/constants.ts`.

### Phase 2: Wave 1 (one PR per feature, in this order)
For each feature: `schema.ts` (Zod DTO) → `types.ts` (domain, inferred where possible) → `mappers.ts` (pure DTO→domain) → `service.ts` (fetch + parse only) → `queries.ts`.
- [ ] 2.1 `network` (also move R1/R2 and tree math out of the service; replace repeated `filter` by role with one `Map` grouping; lift `f0TenantUserId` default and `currentR1 = 70` into constants or params)
- [ ] 2.2 `trades`
- [ ] 2.3 `home`
- [ ] 2.4 `wallet-center`

Per-feature tests (written first, AAA): given a recorded DTO fixture, the service returns the expected domain object; given a malformed DTO, it throws a typed error.

### Phase 3: Cheap compliance sweep (can run in parallel with Phase 2)
- [ ] 3.1 Union → enum for fixed domains: `WithdrawalStatus`, `WithdrawalDtoStatus`, `NotificationKind`, `LedgerEntryType`, `ChainType`, `ClawbackReason`, `Weekday`.
- [ ] 3.2 Magic numbers: `commission-chart.tsx` 300ms mount delay, `notifications/queries.ts` 10_000, `query-client.ts` 60 * 1000.
- [ ] 3.3 `login-form.tsx`: move the direct `fetch('/api/auth/logout')` into the auth service/hook.
- [ ] 3.4 `change-wallet-otp-step.tsx`: move to `useAppForm`.
- [ ] 3.5 Housekeeping: move `dashboard-skeleton-redesign.md` into `docs/`; ensure `tsconfig.tsbuildinfo` is ignored.

### Phase 4: Wave 2 features (same recipe as Phase 2)
`settings-center` (also add `queries.ts`), `exchange-manager`, `notifications`, `overview`, `payout`.

### Phase 5: Selective structure work (only after Phase 2 tests exist)
- [ ] 5.1 Split files > 200 lines, starting with `api/auth/[...path]/route.ts` (430), `affiliate-tree-directory.tsx` (399), `form-context.tsx`, `primitives.tsx`.
- [ ] 5.2 Lazy-load heavy charts (`commission-chart`, `flow-sankey`) with `next/dynamic`.
- [ ] 5.3 Audit `'use client'` per feature; push boundaries down to leaves. Server prefetch + hydrate is **out of scope** until auth/tenant cookie handling is designed separately.
- [ ] 5.4 Add component tests for wallet/trades/settings; add a minimal Playwright smoke flow for login → home.

## Definition of done (per PR)
`bun run verify` green; `any` count in touched feature = 0; no file in the touched feature over 200 lines unless justified in the PR; new/changed UI conforms to `DESIGN.md`.

## Success metrics
- `any` in `src/`: 41 → 0 (wave 1 removes the bulk).
- Every feature follows `schema → types → mappers → service → queries`.
- Fixed-domain unions: 0 remaining.

## Risks
| Risk | Mitigation |
|------|-----------|
| Strict schema rejects real backend payloads | Build fixtures from real responses (`api-architecture.md`, backend repo); use `.passthrough()`/optional where the backend is loose; roll out per feature |
| Behavior drift while moving logic | Write characterization tests against current output before moving code |
| Merge conflicts with in-flight auth work | Phase 0 gate |

## Status (2026-11-28)

Done: Phase 0 (shims removed, branch cut), Phase 1, Phase 2, Phase 3 (enums, constants, forms), Phase 4.
`bun run verify` green (311 tests), `bun run build` green. `any` in `src/`: 41 -> 0. Tests: 212 -> 311.

Remaining (Phase 5):
- Files still > 200 lines: `api/auth/[...path]/route.ts` (430), `form-context.tsx` (384), `primitives.tsx` (376), `network/tree.ts` (371), `network-tree.tsx` (343), `tree-row-card.tsx` (252), `base.service.ts` (340), `tenants.config.ts` (317), `app-sidebar.tsx` (275).
- `'use client'` still 116/198 `.tsx`; audit the remaining features.
- No E2E / component tests yet; no manual check against the real backend.
- Typography section in DESIGN.md is a placeholder.

Verify against the real backend before merging (behavior changed on malformed payloads):
- `createWithdrawal`, `setDefaultPayoutWallet`, `getPayoutStatus`, `retryPayout` now throw `ResponseSchemaError` instead of passing data through.
- `WithdrawalDtoStatus` gained `PENDING` / `NEEDS_REVIEW`; confirm they exist in the backend.
- `Weekday` enum is `mon..sun` but a test fixture uses `'T2'`; confirm the real wire format.
- `getTrade` returns `null` when `ticket`/`symbol`/`closedAt`/`statementAt` is missing; confirm the trade detail page handles `null`.
- `home` split / date fields now default to `0` / `''`.
