# Exchange Manager Legacy Flow Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Permanently remove legacy multi-exchange selector, link exchange banner/modal, and obsolete back buttons, establishing a clean, direct White-Label Exchange Manager flow.

**Architecture:** Single-tenant white-label model where entering `/dashboard/exchange-manager` directly resolves `tenant.exchange.id` via `useCurrentTenant()` and user tier via `useAppUser()`, rendering `<ExchangeDetailContent />` without any intermediate exchange selection or linking gates.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Bun, Tailwind CSS v4.

## Global Constraints
- Delete all 5 dead components completely from disk (`exchange-selector.tsx`, `exchange-cards.tsx`, `link-exchange-banner.tsx`, `link-exchange-modal.tsx`, `exchange-detail-header.tsx`).
- No broken imports or orphaned test cases in the codebase.
- `bun test` and `APP_TENANT=binance bun run build` must succeed with zero errors.

---

### Task 1: Delete Dead Exchange Manager Components

**Files:**
- Delete: `src/features/exchange-manager/components/exchange-selector.tsx`
- Delete: `src/features/exchange-manager/components/exchange-cards.tsx`
- Delete: `src/features/exchange-manager/components/link-exchange-banner.tsx`
- Delete: `src/features/exchange-manager/components/link-exchange-modal.tsx`
- Delete: `src/features/exchange-manager/components/exchange-detail-header.tsx`

**Interfaces:**
- Consumes: None
- Produces: Cleaned component directory in `src/features/exchange-manager/components/`

- [ ] **Step 1: Delete obsolete component files**
```bash
git rm src/features/exchange-manager/components/exchange-selector.tsx \
       src/features/exchange-manager/components/exchange-cards.tsx \
       src/features/exchange-manager/components/link-exchange-banner.tsx \
       src/features/exchange-manager/components/link-exchange-modal.tsx \
       src/features/exchange-manager/components/exchange-detail-header.tsx
```

- [ ] **Step 2: Commit file deletions**
```bash
git commit -m "refactor(exchange-manager): delete legacy selector, cards, banner, and modal components"
```

---

### Task 2: Simplify Auth User Model & Update Tests

**Files:**
- Modify: `src/lib/auth/types.ts`
- Modify: `src/lib/auth/__tests__/auth-abstraction.test.ts`

**Interfaces:**
- Consumes: Clerk `UserResource` metadata
- Produces: `AuthUser` interface with `tier: 'F0' | 'F1' | 'F2'` and `referralCode?: string`

- [ ] **Step 1: Update `src/lib/auth/types.ts`**
Remove `LinkedExchangeDetail` interface and `linkedExchanges` record from `AuthUser`.

```typescript
export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  imageUrl?: string;
  tier: 'F0' | 'F1' | 'F2';
  referralCode?: string;
}

export interface ClerkUserLike {
  id: string;
  primaryEmailAddress?: { emailAddress: string } | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
  publicMetadata?: {
    tier?: string;
    referralCode?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export function mapClerkUserToAuthUser(user: ClerkUserLike | null | undefined): AuthUser | null {
  if (!user) return null;

  const metadata = user.publicMetadata || {};
  const topLevelReferralCode = metadata.referralCode as string | undefined;

  return {
    id: user.id,
    email: user.primaryEmailAddress?.emailAddress || undefined,
    name: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || undefined,
    imageUrl: user.imageUrl || undefined,
    tier: (metadata.tier as 'F0' | 'F1' | 'F2') || 'F0',
    referralCode: topLevelReferralCode || undefined
  };
}
```

- [ ] **Step 2: Update unit tests in `src/lib/auth/__tests__/auth-abstraction.test.ts`**
Remove tests checking `linkedExchanges` and test `tier` and `referralCode` mapping.

- [ ] **Step 3: Run unit tests to verify**
Run: `bun test src/lib/auth/__tests__/auth-abstraction.test.ts`
Expected: PASS

- [ ] **Step 4: Commit changes**
```bash
git add src/lib/auth/types.ts src/lib/auth/__tests__/auth-abstraction.test.ts
git commit -m "refactor(auth): simplify AuthUser model by removing legacy linkedExchanges mapping"
```

---

### Task 3: Refactor Exchange Manager Page

**Files:**
- Modify: `src/app/dashboard/exchange-manager/page.tsx`

**Interfaces:**
- Consumes: `useCurrentTenant()`, `useAppUser()`, `useExchangeParams()`, `ExchangeDetailContent`
- Produces: Standalone `/dashboard/exchange-manager` page

- [ ] **Step 1: Update `src/app/dashboard/exchange-manager/page.tsx`**

```tsx
'use client';

import PageContainer from '@/components/layout/page-container';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { useExchangeParams } from '@/features/exchange-manager/hooks/use-exchange-params';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';
import { useCallback, useState } from 'react';

export default function ExchangeManagerPage() {
  const tenant = useCurrentTenant();
  const { user } = useAppUser();
  const [params, setParams] = useExchangeParams();

  const activeExchangeId = tenant.exchange.id;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  const tier = user?.tier || 'F0';
  const referralCode = user?.referralCode || null;

  const handleSelectNode = useCallback(
    (id: string | undefined, label: string | undefined) => {
      setParams({
        exchange: activeExchangeId,
        node: id || null
      });
      setSelectedNodeLabel(label);
    },
    [activeExchangeId, setParams]
  );

  return (
    <PageContainer
      pageTitle={
        <div className='flex items-center gap-2.5'>
          <span className='text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground'>
            {tenant.exchange.name}
          </span>
        </div>
      }
      pageDescription='Hệ thống quản lý đại lý, cây thành viên và hoa hồng hoàn phí giao dịch'
      pageHeaderAction={
        <div className='flex items-center gap-2 bg-muted/20 border border-border/50 py-1.5 px-3 rounded-xl text-xs font-bold text-muted-foreground shrink-0'>
          <span className='hidden sm:inline'>BẠN ĐANG ĐĂNG NHẬP VỚI TƯ CÁCH:</span>
          <span className='inline sm:hidden'>ĐẠI LÝ:</span>
          <span className='text-primary font-black uppercase tracking-wider'>{tier}</span>
        </div>
      }
    >
      <div className='w-full animate-in fade-in duration-300'>
        <ExchangeDetailContent
          tier={tier}
          selectedExchangeId={activeExchangeId}
          referralCode={referralCode}
          selectedNodeId={selectedNodeId}
          selectedNodeLabel={selectedNodeLabel}
          onSelectNode={handleSelectNode}
        />
      </div>
    </PageContainer>
  );
}
```

- [ ] **Step 2: Run test & build to verify page renders without errors**
Run: `bun run build`
Expected: Build passes with zero errors

- [ ] **Step 3: Commit changes**
```bash
git add src/app/dashboard/exchange-manager/page.tsx
git commit -m "refactor(exchange-manager): clean page component by removing link banner and modal"
```

---

### Task 4: Documentation Alignment & Full Verification

**Files:**
- Modify: `docs/spec.md`
- Modify: `docs/auth-setup.md`

**Interfaces:**
- Consumes: Current clean implementation
- Produces: Up-to-date documentation and clean test/build results

- [ ] **Step 1: Update `docs/spec.md` and `docs/auth-setup.md`**
Remove any lingering mentions of `<LinkExchangeBanner />` or `linkedExchanges` map from documentation files.

- [ ] **Step 2: Run full unit test suite**
Run: `bun test`
Expected: All tests pass.

- [ ] **Step 3: Run multi-tenant production build**
Run: `APP_TENANT=binance bun run build`
Expected: Build succeeds with 0 errors.

- [ ] **Step 4: Commit documentation & verification changes**
```bash
git add docs/spec.md docs/auth-setup.md
git commit -m "docs: sync spec and auth-setup with clean white-label exchange manager"
```
