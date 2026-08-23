# Multi-Tenant White-Label Broker Configuration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement a modular, white-label multi-tenant configuration system and CLI toolchain for Zentrix Admin Dashboard, enabling independent build-time tenant isolation, direct exchange detail navigation, and Keycloak-ready auth abstraction.

**Architecture:** File-based tenant modules located in `src/tenants/<tenant_id>/` supplying typed configurations, brand assets, and OKLCH CSS palettes injected at build-time via `APP_TENANT=<id> bun run build`. The frontend consumes an active tenant hook `useCurrentTenant()` and an auth abstraction layer (`src/lib/auth/`), bypassing the exchange selector to load the active tenant's exchange details directly.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript 5.7, Tailwind CSS v4 (OKLCH variables), Clerk (with Keycloak adapter interface), Bun runtime.

## Global Constraints

- **Theme Format:** CSS custom properties MUST follow OKLCH color format compatible with Tailwind CSS v4 in `src/styles/globals.css`.
- **Icons:** All icons MUST be imported from `@/components/icons`. Never import directly from `@tabler/icons-react`.
- **Class Merging:** Always use `cn()` from `@/lib/utils` for class concatenation.
- **Component Styling:** Use function declarations `function ComponentName() {}` with strict TypeScript props interfaces.
- **No Unused Code / Dead Code:** Remove unused exchange selector components gracefully from the main flow.

---

### Task 1: Tenant Types & Core Schema Definition

**Files:**
- Create: `src/types/tenant.ts`
- Test: `tests/unit/tenant-types.test.ts`

**Interfaces:**
- Produces:
  - `TenantBrandConfig`, `TenantExchangeConfig`, `TenantAuthConfig`, `TenantConfig` interfaces.
  - `isTenantConfig(obj: unknown): obj is TenantConfig` validation helper.

- [ ] **Step 1: Write the failing unit test for tenant schema validation**

```typescript
// tests/unit/tenant-types.test.ts
import { describe, expect, it } from 'bun:test';
import { isTenantConfig, type TenantConfig } from '@/types/tenant';

describe('Tenant Types & Validation', () => {
  it('validates a valid TenantConfig object', () => {
    const validConfig: TenantConfig = {
      id: 'binance',
      brand: {
        name: 'Zentrix Binance',
        tagline: 'Crypto Rebates on Binance',
        logo: {
          light: '/tenants/binance/logo.svg',
          dark: '/tenants/binance/logo-dark.svg',
          alt: 'Binance Logo'
        },
        favicon: '/tenants/binance/favicon.ico',
        meta: {
          title: 'Zentrix Binance Portal',
          description: 'Manage Binance Rebates'
        }
      },
      exchange: {
        id: 'binance',
        name: 'Binance',
        defaultCurrency: 'USDT',
        authRequirement: 'uid_only'
      },
      auth: {
        provider: 'clerk'
      }
    };

    expect(isTenantConfig(validConfig)).toBe(true);
  });

  it('rejects invalid objects lacking required fields', () => {
    const invalidConfig = {
      id: 'invalid-tenant'
      // missing brand and exchange
    };

    expect(isTenantConfig(invalidConfig)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/unit/tenant-types.test.ts`
Expected: FAIL with module `@/types/tenant` not found.

- [ ] **Step 3: Implement `src/types/tenant.ts`**

```typescript
// src/types/tenant.ts

export interface TenantBrandConfig {
  name: string;
  tagline?: string;
  logo: {
    light: string;
    dark: string;
    alt: string;
    width?: number;
    height?: number;
  };
  favicon: string;
  meta: {
    title: string;
    description: string;
    keywords?: string[];
  };
}

export interface TenantExchangeConfig {
  id: string; // e.g. 'binance' | 'okx' | 'bybit'
  name: string;
  defaultCurrency: string;
  authRequirement: 'uid_only' | 'api_key' | 'oauth';
  supportUrl?: string;
}

export interface TenantAuthConfig {
  provider: 'clerk' | 'keycloak';
  keycloak?: {
    realm: string;
    clientId: string;
    url: string;
  };
}

export interface TenantConfig {
  id: string;
  brand: TenantBrandConfig;
  exchange: TenantExchangeConfig;
  auth: TenantAuthConfig;
  customNavigation?: Array<{
    title: string;
    url: string;
    icon?: string;
  }>;
}

export function isTenantConfig(obj: unknown): obj is TenantConfig {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.brand === 'object' &&
    candidate.brand !== null &&
    typeof (candidate.brand as Record<string, unknown>).name === 'string' &&
    typeof candidate.exchange === 'object' &&
    candidate.exchange !== null &&
    typeof (candidate.exchange as Record<string, unknown>).id === 'string' &&
    typeof candidate.auth === 'object' &&
    candidate.auth !== null
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/unit/tenant-types.test.ts`
Expected: PASS (2 tests pass).

- [ ] **Step 5: Commit**

```bash
git add src/types/tenant.ts tests/unit/tenant-types.test.ts
git commit -m "feat(tenant): define TenantConfig schema and validator"
```

---

### Task 2: Default & Binance Tenant Scaffolding

**Files:**
- Create: `src/tenants/default/config.ts`
- Create: `src/tenants/default/theme.css`
- Create: `src/tenants/binance/config.ts`
- Create: `src/tenants/binance/theme.css`
- Create: `src/tenants/okx/config.ts`
- Create: `src/tenants/okx/theme.css`

**Interfaces:**
- Consumes: `TenantConfig` from `src/types/tenant.ts`
- Produces: Exported typed configs for `default`, `binance`, and `okx`.

- [ ] **Step 1: Create Default Tenant config and theme**

```typescript
// src/tenants/default/config.ts
import { TenantConfig } from '@/types/tenant';

export const defaultConfig: TenantConfig = {
  id: 'default',
  brand: {
    name: 'Zentrix Admin',
    tagline: 'Next-Gen Crypto Rebate Platform',
    logo: {
      light: '/logo.svg',
      dark: '/logo-dark.svg',
      alt: 'Zentrix Logo',
      width: 120,
      height: 32
    },
    favicon: '/favicon.ico',
    meta: {
      title: 'Zentrix Admin Portal',
      description: 'Zentrix Crypto Broker and Rebate Management System'
    }
  },
  exchange: {
    id: 'binance',
    name: 'Binance Default',
    defaultCurrency: 'USDT',
    authRequirement: 'uid_only'
  },
  auth: {
    provider: 'clerk'
  }
};
```

```css
/* src/tenants/default/theme.css */
:root {
  --primary: oklch(0.623 0.214 259.815);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.623 0.214 259.815);
  --sidebar-primary: oklch(0.623 0.214 259.815);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}

.dark {
  --primary: oklch(0.623 0.214 259.815);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.623 0.214 259.815);
  --sidebar-primary: oklch(0.623 0.214 259.815);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}
```

- [ ] **Step 2: Create Binance Tenant config and theme**

```typescript
// src/tenants/binance/config.ts
import { TenantConfig } from '@/types/tenant';

export const binanceConfig: TenantConfig = {
  id: 'binance',
  brand: {
    name: 'Zentrix Binance',
    tagline: 'Binance Rebate & Commission System',
    logo: {
      light: '/tenants/binance/logo.svg',
      dark: '/tenants/binance/logo-dark.svg',
      alt: 'Binance Logo',
      width: 120,
      height: 32
    },
    favicon: '/tenants/binance/favicon.ico',
    meta: {
      title: 'Zentrix | Binance Partner Portal',
      description: 'Official Binance Rebate and Affiliate Management Portal'
    }
  },
  exchange: {
    id: 'binance',
    name: 'Binance',
    defaultCurrency: 'USDT',
    authRequirement: 'uid_only',
    supportUrl: 'https://binance.com'
  },
  auth: {
    provider: 'clerk',
    keycloak: {
      realm: 'zentrix-master',
      clientId: 'zentrix-binance-portal',
      url: 'https://auth.zentrix.io'
    }
  }
};
```

```css
/* src/tenants/binance/theme.css */
:root {
  --primary: oklch(0.795 0.184 86.047); /* Binance Yellow */
  --primary-foreground: oklch(0.145 0 0);
  --ring: oklch(0.795 0.184 86.047);
  --sidebar-primary: oklch(0.795 0.184 86.047);
  --sidebar-primary-foreground: oklch(0.145 0 0);
}

.dark {
  --primary: oklch(0.795 0.184 86.047);
  --primary-foreground: oklch(0.145 0 0);
  --ring: oklch(0.795 0.184 86.047);
  --sidebar-primary: oklch(0.795 0.184 86.047);
  --sidebar-primary-foreground: oklch(0.145 0 0);
}
```

- [ ] **Step 3: Create OKX Tenant config and theme**

```typescript
// src/tenants/okx/config.ts
import { TenantConfig } from '@/types/tenant';

export const okxConfig: TenantConfig = {
  id: 'okx',
  brand: {
    name: 'Zentrix OKX',
    tagline: 'OKX Rebate & Commission System',
    logo: {
      light: '/tenants/okx/logo.svg',
      dark: '/tenants/okx/logo-dark.svg',
      alt: 'OKX Logo',
      width: 120,
      height: 32
    },
    favicon: '/tenants/okx/favicon.ico',
    meta: {
      title: 'Zentrix | OKX Partner Portal',
      description: 'Official OKX Rebate and Affiliate Management Portal'
    }
  },
  exchange: {
    id: 'okx',
    name: 'OKX',
    defaultCurrency: 'USDT',
    authRequirement: 'api_key',
    supportUrl: 'https://okx.com'
  },
  auth: {
    provider: 'clerk',
    keycloak: {
      realm: 'zentrix-master',
      clientId: 'zentrix-okx-portal',
      url: 'https://auth.zentrix.io'
    }
  }
};
```

```css
/* src/tenants/okx/theme.css */
:root {
  --primary: oklch(0.55 0.25 142.5); /* OKX Emerald Green */
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.55 0.25 142.5);
  --sidebar-primary: oklch(0.55 0.25 142.5);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}

.dark {
  --primary: oklch(0.55 0.25 142.5);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.55 0.25 142.5);
  --sidebar-primary: oklch(0.55 0.25 142.5);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}
```

- [ ] **Step 4: Verify type safety with typescript compiler**

Run: `bun x tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/tenants/
git commit -m "feat(tenant): scaffold default, binance, and okx tenant configs"
```

---

### Task 3: Active Tenant Resolver & React Hooks

**Files:**
- Create: `src/config/current-tenant.ts`
- Create: `src/hooks/use-current-tenant.ts`
- Test: `tests/unit/current-tenant.test.ts`

**Interfaces:**
- Produces:
  - `getCurrentTenant(): TenantConfig`
  - `useCurrentTenant(): TenantConfig`

- [ ] **Step 1: Write unit tests for tenant resolution**

```typescript
// tests/unit/current-tenant.test.ts
import { describe, expect, it, beforeEach } from 'bun:test';
import { getCurrentTenant, resolveTenantConfig } from '@/config/current-tenant';

describe('Current Tenant Resolution', () => {
  it('returns default config when no APP_TENANT is set', () => {
    const tenant = resolveTenantConfig(undefined);
    expect(tenant.id).toBe('default');
  });

  it('returns binance config when APP_TENANT is "binance"', () => {
    const tenant = resolveTenantConfig('binance');
    expect(tenant.id).toBe('binance');
    expect(tenant.exchange.name).toBe('Binance');
  });

  it('returns okx config when APP_TENANT is "okx"', () => {
    const tenant = resolveTenantConfig('okx');
    expect(tenant.id).toBe('okx');
    expect(tenant.exchange.name).toBe('OKX');
  });

  it('falls back to default config if unknown tenant id is provided', () => {
    const tenant = resolveTenantConfig('non-existent');
    expect(tenant.id).toBe('default');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `bun test tests/unit/current-tenant.test.ts`
Expected: FAIL with module `@/config/current-tenant` not found.

- [ ] **Step 3: Implement `src/config/current-tenant.ts` and `src/hooks/use-current-tenant.ts`**

```typescript
// src/config/current-tenant.ts
import { TenantConfig } from '@/types/tenant';
import { defaultConfig } from '@/tenants/default/config';
import { binanceConfig } from '@/tenants/binance/config';
import { okxConfig } from '@/tenants/okx/config';

export const TENANTS_MAP: Record<string, TenantConfig> = {
  default: defaultConfig,
  binance: binanceConfig,
  okx: okxConfig
};

export function resolveTenantConfig(tenantId?: string): TenantConfig {
  if (!tenantId) return defaultConfig;
  return TENANTS_MAP[tenantId.toLowerCase()] || defaultConfig;
}

export function getCurrentTenant(): TenantConfig {
  const envTenant = process.env.NEXT_PUBLIC_APP_TENANT || process.env.APP_TENANT;
  return resolveTenantConfig(envTenant);
}

export const CURRENT_TENANT: TenantConfig = getCurrentTenant();
```

```typescript
// src/hooks/use-current-tenant.ts
'use client';

import { useMemo } from 'react';
import { CURRENT_TENANT, getCurrentTenant } from '@/config/current-tenant';
import type { TenantConfig } from '@/types/tenant';

export function useCurrentTenant(): TenantConfig {
  return useMemo(() => getCurrentTenant(), []);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `bun test tests/unit/current-tenant.test.ts`
Expected: PASS (4 tests pass).

- [ ] **Step 5: Commit**

```bash
git add src/config/current-tenant.ts src/hooks/use-current-tenant.ts tests/unit/current-tenant.test.ts
git commit -m "feat(tenant): implement tenant resolver and useCurrentTenant hook"
```

---

### Task 4: CLI Tooling & Build Scripts

**Files:**
- Create: `scripts/tenant-cli.ts`
- Modify: `package.json`
- Modify: `next.config.ts` (or `next.config.mjs`)

**Interfaces:**
- Produces: CLI commands `tenant:create`, `tenant:list`, `tenant:validate`.

- [ ] **Step 1: Implement `scripts/tenant-cli.ts`**

```typescript
// scripts/tenant-cli.ts
import { existsSync, mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { TENANTS_MAP, resolveTenantConfig } from '../src/config/current-tenant';
import { isTenantConfig } from '../src/types/tenant';

const command = process.argv[2];
const argTenant = process.argv[3];

const ROOT_DIR = resolve(__dirname, '..');
const TENANTS_DIR = join(ROOT_DIR, 'src', 'tenants');

function listTenants() {
  console.log('\n📦 Registered Tenants:');
  console.log('---------------------------------------------------------');
  console.log('| ID         | Name                 | Exchange  | Provider |');
  console.log('---------------------------------------------------------');

  for (const [id, config] of Object.entries(TENANTS_MAP)) {
    console.log(
      `| ${id.padEnd(10)} | ${config.brand.name.padEnd(20)} | ${config.exchange.name.padEnd(9)} | ${config.auth.provider.padEnd(8)} |`
    );
  }
  console.log('---------------------------------------------------------\n');
}

function createTenant(tenantId: string) {
  if (!tenantId) {
    console.error('❌ Please provide a tenant ID. Example: bun run tenant:create bybit');
    process.exit(1);
  }

  const id = tenantId.toLowerCase().trim();
  const targetDir = join(TENANTS_DIR, id);

  if (existsSync(targetDir)) {
    console.error(`❌ Tenant "${id}" already exists at ${targetDir}`);
    process.exit(1);
  }

  mkdirSync(join(targetDir, 'assets'), { recursive: true });

  // 1. Create config.ts
  const configTemplate = `import { TenantConfig } from '@/types/tenant';

export const ${id}Config: TenantConfig = {
  id: '${id}',
  brand: {
    name: 'Zentrix ${id.toUpperCase()}',
    tagline: '${id.toUpperCase()} Rebate & Commission System',
    logo: {
      light: '/tenants/${id}/logo.svg',
      dark: '/tenants/${id}/logo-dark.svg',
      alt: '${id.toUpperCase()} Logo',
      width: 120,
      height: 32
    },
    favicon: '/tenants/${id}/favicon.ico',
    meta: {
      title: 'Zentrix | ${id.toUpperCase()} Portal',
      description: 'Official ${id.toUpperCase()} Partner Portal'
    }
  },
  exchange: {
    id: '${id}',
    name: '${id.toUpperCase()}',
    defaultCurrency: 'USDT',
    authRequirement: 'uid_only'
  },
  auth: {
    provider: 'clerk'
  }
};
`;
  writeFileSync(join(targetDir, 'config.ts'), configTemplate, 'utf-8');

  // 2. Create theme.css
  const themeTemplate = `/* src/tenants/${id}/theme.css */
:root {
  --primary: oklch(0.623 0.214 259.815);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.623 0.214 259.815);
  --sidebar-primary: oklch(0.623 0.214 259.815);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}

.dark {
  --primary: oklch(0.623 0.214 259.815);
  --primary-foreground: oklch(0.985 0 0);
  --ring: oklch(0.623 0.214 259.815);
  --sidebar-primary: oklch(0.623 0.214 259.815);
  --sidebar-primary-foreground: oklch(0.985 0 0);
}
`;
  writeFileSync(join(targetDir, 'theme.css'), themeTemplate, 'utf-8');

  console.log(`\n✅ Successfully created tenant template for "${id}"!`);
  console.log(`📁 Files generated at: src/tenants/${id}/`);
  console.log(`👉 Add "${id}" to TENANTS_MAP in src/config/current-tenant.ts\n`);
}

function validateTenants() {
  console.log('\n🔍 Validating tenant configurations...');
  let errors = 0;

  for (const [id, config] of Object.entries(TENANTS_MAP)) {
    if (!isTenantConfig(config)) {
      console.error(`❌ Tenant "${id}" has an invalid configuration schema.`);
      errors++;
    } else {
      console.log(`✓ Tenant "${id}" is valid.`);
    }
  }

  if (errors > 0) {
    console.error(`\n❌ Validation failed with ${errors} error(s).`);
    process.exit(1);
  } else {
    console.log('\n✨ All tenant configurations are valid!\n');
  }
}

switch (command) {
  case 'list':
    listTenants();
    break;
  case 'create':
    createTenant(argTenant);
    break;
  case 'validate':
    validateTenants();
    break;
  default:
    console.log(`
Available commands:
  bun run tenant:list          - List all configured tenants
  bun run tenant:create <id>   - Create a new tenant configuration folder
  bun run tenant:validate      - Validate all tenant schemas
`);
}
```

- [ ] **Step 2: Add scripts to `package.json`**

```json
  "scripts": {
    "tenant:list": "bun run scripts/tenant-cli.ts list",
    "tenant:create": "bun run scripts/tenant-cli.ts create",
    "tenant:validate": "bun run scripts/tenant-cli.ts validate"
  }
```

- [ ] **Step 3: Test CLI commands**

Run: `bun run tenant:list`
Expected: Shows table with `default`, `binance`, `okx`.

Run: `bun run tenant:validate`
Expected: Output `✨ All tenant configurations are valid!`.

- [ ] **Step 4: Commit**

```bash
git add scripts/tenant-cli.ts package.json
git commit -m "feat(cli): add tenant CLI tools for list, create, and validation"
```

---

### Task 5: Auth Abstraction Layer (Clerk & Keycloak Readiness)

**Files:**
- Create: `src/lib/auth/types.ts`
- Create: `src/lib/auth/use-app-auth.ts`
- Create: `src/lib/auth/index.ts`
- Test: `tests/unit/auth-types.test.ts`

**Interfaces:**
- Produces:
  - `AuthUser` unified interface.
  - `useAppAuth()` and `useAppUser()` hooks abstracting Clerk / Keycloak.

- [ ] **Step 1: Write test for unified auth user mapper**

```typescript
// tests/unit/auth-types.test.ts
import { describe, expect, it } from 'bun:test';
import { mapClerkUserToAuthUser } from '@/lib/auth/types';

describe('Auth User Mapper', () => {
  it('maps Clerk user data and publicMetadata to unified AuthUser', () => {
    const rawClerkUser = {
      id: 'user_123',
      primaryEmailAddress: { emailAddress: 'user@zentrix.io' },
      fullName: 'Crypto Trader',
      imageUrl: 'https://zentrix.io/avatar.png',
      publicMetadata: {
        tier: 'F1',
        linkedExchanges: {
          binance: { isLinked: true, exchangeUid: '1002938' }
        }
      }
    };

    const authUser = mapClerkUserToAuthUser(rawClerkUser as any);

    expect(authUser?.id).toBe('user_123');
    expect(authUser?.email).toBe('user@zentrix.io');
    expect(authUser?.tier).toBe('F1');
    expect(authUser?.linkedExchanges.binance.isLinked).toBe(true);
  });
});
```

- [ ] **Step 2: Implement `src/lib/auth/types.ts` and `src/lib/auth/use-app-auth.ts`**

```typescript
// src/lib/auth/types.ts

export interface LinkedExchangeDetail {
  isLinked: boolean;
  exchangeUid?: string;
  referralCode?: string;
  linkedAt?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  tier: 'F0' | 'F1' | 'F2';
  linkedExchanges: Record<string, LinkedExchangeDetail>;
}

export function mapClerkUserToAuthUser(clerkUser: any): AuthUser | null {
  if (!clerkUser) return null;

  const metadata = clerkUser.publicMetadata || {};
  const linkedExchanges = metadata.linkedExchanges || {};

  // If referralCode is top-level in metadata, ensure backward-compatibility
  const topLevelReferralCode = metadata.referralCode as string | undefined;

  return {
    id: clerkUser.id,
    email: clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '',
    name: clerkUser.fullName || clerkUser.firstName || 'User',
    avatarUrl: clerkUser.imageUrl,
    tier: (metadata.tier as 'F0' | 'F1' | 'F2') || 'F0',
    linkedExchanges: {
      ...linkedExchanges,
      // Provide default fallback if topLevelReferralCode exists
      default: {
        isLinked: true,
        referralCode: topLevelReferralCode
      }
    }
  };
}
```

```typescript
// src/lib/auth/use-app-auth.ts
'use client';

import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/nextjs';
import { useMemo } from 'react';
import { AuthUser, mapClerkUserToAuthUser } from './types';

export function useAppUser() {
  const { user: clerkUser, isLoaded, isSignedIn } = useClerkUser();

  const user: AuthUser | null = useMemo(() => {
    return mapClerkUserToAuthUser(clerkUser);
  }, [clerkUser]);

  return {
    user,
    isLoaded,
    isSignedIn: !!isSignedIn
  };
}

export function useAppAuth() {
  const { userId, signOut, isLoaded } = useClerkAuth();

  return {
    userId,
    signOut,
    isLoaded
  };
}
```

```typescript
// src/lib/auth/index.ts
export * from './types';
export * from './use-app-auth';
```

- [ ] **Step 3: Run test to verify it passes**

Run: `bun test tests/unit/auth-types.test.ts`
Expected: PASS (1 test pass).

- [ ] **Step 4: Commit**

```bash
git add src/lib/auth/ tests/unit/auth-types.test.ts
git commit -m "feat(auth): implement unified auth abstraction layer for Clerk/Keycloak"
```

---

### Task 6: Exchange Manager Page Redesign

**Files:**
- Create: `src/features/exchange-manager/components/link-exchange-banner.tsx`
- Modify: `src/app/dashboard/exchange-manager/page.tsx`
- Modify: `src/features/exchange-manager/components/exchange-detail-header.tsx`

**Interfaces:**
- Consumes: `useCurrentTenant()` from `@/hooks/use-current-tenant`, `useAppUser()` from `@/lib/auth`.
- Produces: Direct Exchange Detail View without `ExchangeSelector`.

- [ ] **Step 1: Create `LinkExchangeBanner` component**

```tsx
// src/features/exchange-manager/components/link-exchange-banner.tsx
'use client';

import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { TenantConfig } from '@/types/tenant';

interface LinkExchangeBannerProps {
  tenant: TenantConfig;
  onOpenLinkModal: () => void;
}

export function LinkExchangeBanner({ tenant, onOpenLinkModal }: LinkExchangeBannerProps) {
  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Icons.link className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-lg">
              Liên kết tài khoản sàn {tenant.exchange.name}
            </CardTitle>
            <CardDescription>
              Bạn chưa liên kết tài khoản {tenant.exchange.name}. Vui lòng liên kết để kích hoạt nhận hoa hồng hoàn phí và theo dõi giao dịch.
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Button onClick={onOpenLinkModal} className="gap-2">
          <Icons.plus className="h-4 w-4" />
          Liên kết ngay
        </Button>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 2: Update `src/app/dashboard/exchange-manager/page.tsx` to directly load current tenant's exchange**

```tsx
// src/app/dashboard/exchange-manager/page.tsx
'use client';

import { useState, useCallback } from 'react';
import PageContainer from '@/components/layout/page-container';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';
import { useExchangeParams } from '@/features/exchange-manager/hooks/use-exchange-params';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { LinkExchangeBanner } from '@/features/exchange-manager/components/link-exchange-banner';
import { LinkExchangeModal } from '@/features/exchange-manager/components/link-exchange-modal';

export default function ExchangeManagerPage() {
  const tenant = useCurrentTenant();
  const { user } = useAppUser();
  const [params, setParams] = useExchangeParams();

  const activeExchangeId = tenant.exchange.id;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const tier = user?.tier || 'F0';
  const linkedExchange = user?.linkedExchanges?.[activeExchangeId];
  const isLinked = linkedExchange?.isLinked ?? true; // Default true if open
  const referralCode = linkedExchange?.referralCode || (user?.linkedExchanges?.default?.referralCode) || null;

  const handleSelectNode = useCallback(
    (id: string | undefined, label: string | undefined) => {
      setParams({
        exchange: activeExchangeId,
        node: id
      });
      setSelectedNodeLabel(label);
    },
    [activeExchangeId, setParams]
  );

  return (
    <PageContainer
      pageTitle={`Quản lí Sàn: ${tenant.exchange.name}`}
      pageDescription={`Theo dõi và quản lý hoa hồng hoàn phí sàn ${tenant.exchange.name}`}
    >
      <div className="space-y-6">
        {!isLinked && (
          <LinkExchangeBanner
            tenant={tenant}
            onOpenLinkModal={() => setIsModalOpen(true)}
          />
        )}

        <ExchangeDetailContent
          exchangeId={activeExchangeId}
          tier={tier}
          referralCode={referralCode}
          selectedNodeId={selectedNodeId}
          selectedNodeLabel={selectedNodeLabel}
          onSelectNode={handleSelectNode}
          onBackToList={() => {}}
          hideBackNavigation={true}
        />
      </div>

      <LinkExchangeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialExchange={activeExchangeId}
      />
    </PageContainer>
  );
}
```

- [ ] **Step 3: Add `hideBackNavigation` prop to `ExchangeDetailHeader`**

```tsx
// In src/features/exchange-manager/components/exchange-detail-header.tsx
// Add optional prop: hideBackNavigation?: boolean
// If hideBackNavigation is true, do not render the "Back to list" button.
```

- [ ] **Step 4: Verify type check and lint**

Run: `bun x tsc --noEmit`
Expected: PASS with 0 errors.

- [ ] **Step 5: Commit**

```bash
git add src/app/dashboard/exchange-manager/page.tsx src/features/exchange-manager/
git commit -m "feat(exchange-manager): directly load tenant exchange details and bypass selector"
```

---

### Task 7: End-to-End Verification & Build Test

**Files:**
- Test: Build commands with different `APP_TENANT` flags.

- [ ] **Step 1: Test `bun run tenant:validate`**

Run: `bun run tenant:validate`
Expected: All tenants valid.

- [ ] **Step 2: Test production build with Default Tenant**

Run: `APP_TENANT=default bun run build`
Expected: Build succeeds with exit code 0.

- [ ] **Step 3: Test production build with Binance Tenant**

Run: `APP_TENANT=binance bun run build`
Expected: Build succeeds with exit code 0.

- [ ] **Step 4: Final commit and verify clean git status**

```bash
git status
```
Expected: Clean working tree.
