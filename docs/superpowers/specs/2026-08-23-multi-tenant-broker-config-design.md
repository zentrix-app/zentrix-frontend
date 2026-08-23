# Design Document: Multi-Tenant White-Label Broker Configuration & Architecture

- **Date:** 2026-08-23
- **Status:** Approved
- **Target Release:** Zentrix Admin Dashboard v1.1.0

---

## 1. Overview & Business Context

Zentrix Admin Dashboard is evolving from a single-brand portal into a **White-Label, Multi-Tenant Architecture** where each crypto exchange / broker partner operates on an independent domain (e.g., `binance.zentrix.io`, `okx.zentrix.io`, `broker-a.com`) with:
1. **Custom Branding:** Unique color palettes (OKLCH CSS variables), logos (light/dark), favicons, and SEO metadata.
2. **Feature Flags:** Modular toggling of UI sections (Tree diagrams, covenant configuration, transaction tables, referral code generation).
3. **Direct Exchange Navigation:** The Exchange Manager page (`/dashboard/exchange-manager`) opens directly into the active tenant's exchange details without an intermediate exchange selector.
4. **Independent Build Isolation:** Each tenant has an independent build command (e.g., `APP_TENANT=binance bun run build`), producing standalone deployment artifacts with zero cross-tenant code or asset leakage.
5. **Keycloak-Ready Authentication:** An authentication abstraction layer decoupling the UI from the current auth provider (Clerk) to enable seamless transition to Keycloak (OpenID Connect / OAuth2).

---

## 2. System Architecture

```
+-----------------------------------------------------------------------------------+
|                               Source Code Repository                              |
+-----------------------------------------------------------------------------------+
                                          |
                      +-------------------+-------------------+
                      |                                       |
           [Build Time Configuration]                [Runtime Execution]
                      |                                       |
         +------------v------------+                 +--------v--------+
         | scripts/tenant-cli.ts   |                 | Current Tenant  |
         | APP_TENANT=<tenant_id>  |                 | Context Hook    |
         +------------+------------+                 +--------+--------+
                      |                                       |
         +------------v------------+                 +--------v--------+
         | src/tenants/<tenant_id> |                 | Layouts & Pages |
         | - config.ts             |                 | - Brand Logo    |
         | - theme.css             |                 | - Theme OKLCH   |
         | - assets/               |                 | - Feature Flags |
         +------------+------------+                 +--------+--------+
                      |                                       |
         +------------v------------+                 +--------v--------+
         | Bundled App Output      |                 | Auth Layer      |
         | (Only Active Tenant)    |                 | (Clerk/Keycloak)|
         +-------------------------+                 +-----------------+
```

---

## 3. Directory & File Structure

```text
src/
├── types/
│   └── tenant.ts                    # TenantConfig interface & types
├── tenants/
│   ├── default/                     # Fallback / generic tenant
│   │   ├── config.ts
│   │   ├── theme.css
│   │   └── assets/
│   │       ├── logo.svg
│   │       ├── logo-dark.svg
│   │       └── favicon.ico
│   ├── binance/                     # Binance White-label tenant
│   │   ├── config.ts
│   │   ├── theme.css
│   │   └── assets/
│   └── okx/                         # OKX White-label tenant
│       ├── config.ts
│       ├── theme.css
│       └── assets/
├── config/
│   ├── current-tenant.ts            # Active tenant resolver (build & runtime fallback)
│   └── nav-config.ts                # Updated with tenant feature flags filtering
├── hooks/
│   ├── use-current-tenant.ts        # React hook to access active tenant config
│   └── use-tenant-features.ts       # Utility hook for feature flag gating
├── lib/
│   └── auth/
│       ├── types.ts                 # Generic AuthUser & AuthSession types
│       ├── auth-context.tsx         # Unified AuthContext provider
│       ├── adapters/
│       │   ├── clerk-adapter.ts     # Current Clerk implementation
│       │   └── keycloak-adapter.ts  # Keycloak OIDC adapter (future-ready)
│       └── index.ts
├── features/
│   └── exchange-manager/
│       └── components/
│           ├── exchange-detail-content.tsx # Refactored with feature flags
│           └── link-exchange-banner.tsx    # Banner displayed when unlinked
scripts/
└── tenant-cli.ts                    # CLI generator & validator for tenants
```

---

## 4. Detailed Specifications

### 4.1. Tenant Configuration Schema (`src/types/tenant.ts`)

```typescript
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

export interface TenantFeatureFlags {
  enableTreeDiagram: boolean;        // Tier F0/F1/F2 referral tree
  enableCovenantConfig: boolean;    // Commission rebate/covenant settings
  enableTransactionsTable: boolean; // Transactions history data table
  enableReferralCodes: boolean;     // Referral code generation & sharing
  enableNotifications: boolean;     // Notification center & push alerts
  enableDarkModeToggle: boolean;    // Allow users to switch dark/light mode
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
  features: TenantFeatureFlags;
  auth: TenantAuthConfig;
  customNavigation?: Array<{
    title: string;
    url: string;
    icon?: string;
  }>;
}
```

### 4.2. Styling & Theme Architecture

Each tenant contains an isolated `theme.css` overriding Tailwind CSS v4 custom properties in OKLCH format:

```css
/* src/tenants/binance/theme.css */
:root {
  --primary: oklch(0.795 0.184 86.047);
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

At build time (`next.config.ts`), the build system injects the active tenant's `theme.css` directly into `src/styles/theme.css`, ensuring zero runtime overhead or CSS flash.

---

### 4.3. CLI Tooling & Commands

Add scripts to `package.json`:

```json
{
  "scripts": {
    "tenant:create": "bun run scripts/tenant-cli.ts create",
    "tenant:list": "bun run scripts/tenant-cli.ts list",
    "tenant:validate": "bun run scripts/tenant-cli.ts validate",
    "dev:tenant": "bun run scripts/tenant-cli.ts dev",
    "build:tenant": "bun run scripts/tenant-cli.ts build"
  }
}
```

#### CLI Functions (`scripts/tenant-cli.ts`):
1. **`tenant:create <id>`:**
   - Prompts for Tenant Name, Exchange ID, Brand Color (Hex/OKLCH), and Features.
   - Automatically generates the folder `src/tenants/<id>/` with `config.ts`, `theme.css`, and default placeholder assets.
2. **`tenant:list`:**
   - Scans `src/tenants/` and displays a table of configured tenants, associated exchange IDs, and feature flag summaries.
3. **`tenant:validate`:**
   - Type-checks all tenant configs against `TenantConfig` schema to prevent runtime misconfigurations.

---

### 4.4. Authentication Layer (Clerk & Keycloak Migration Readiness)

#### Unified User Model:
```typescript
export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  tier: 'F0' | 'F1' | 'F2';
  linkedExchanges: Record<string, {
    isLinked: boolean;
    exchangeUid?: string;
    referralCode?: string;
    linkedAt?: string;
  }>;
}
```

#### Adapter Contract:
```typescript
export interface AuthAdapter {
  useUser: () => { user: AuthUser | null; isLoaded: boolean; isSignedIn: boolean };
  useAuth: () => { userId: string | null; signOut: (options?: { redirectUrl?: string }) => Promise<void> };
  protectRoute: () => Promise<void>;
}
```

- When running on **Clerk**, the adapter maps `user.publicMetadata.linkedExchanges` and `user.publicMetadata.tier`.
- When transitioning to **Keycloak**, the adapter connects to Keycloak OIDC session cookies and reads user attributes without changing consumer components.

---

### 4.5. Exchange Manager Page Redesign (`/dashboard/exchange-manager`)

1. **Elimination of `ExchangeSelector`:**
   - When the user navigates to `/dashboard/exchange-manager`, the page immediately resolves `currentTenant.exchange.id`.
   - The dropdown / card selection step is bypassed.
2. **Unlinked Exchange State Handling:**
   - If `user.linkedExchanges[currentTenant.exchange.id]?.isLinked === false`, the page displays `<LinkExchangeBanner />` with an inline modal to enter Exchange UID / API Key.
3. **Feature Flag Dynamic Rendering:**
   - `<TreeDiagramSection />` only renders if `features.enableTreeDiagram === true`.
   - `<CovenantConfigCard />` only renders if `features.enableCovenantConfig === true`.
   - `<TransactionTable />` only renders if `features.enableTransactionsTable === true`.
   - `<ReferralCodeCard />` only renders if `features.enableReferralCodes === true`.

---

## 5. Verification & Test Plan

1. **CLI Commands Verification:**
   - Run `bun run tenant:create test-broker` -> Verify template files created with valid TypeScript types.
   - Run `bun run tenant:list` -> Confirm table displays registered tenants accurately.
2. **Build Isolation Verification:**
   - Run `APP_TENANT=binance bun run build` -> Verify build succeeds, primary color matches Binance palette, and no OKX assets exist in output bundle.
3. **Page Flow & UI Verification:**
   - Navigate to `/dashboard/exchange-manager` -> Confirm direct transition to Binance exchange details without selector step.
   - Toggle `features.enableTreeDiagram = false` in `src/tenants/binance/config.ts` -> Confirm Tree diagram is cleanly omitted from the view.
4. **Auth Flow Verification:**
   - Verify unlinked account prompts the link modal/banner for the active tenant's exchange.

---

## 6. Migration & Rollout Steps

1. **Step 1:** Create `src/types/tenant.ts` and scaffold `src/tenants/default/` and `src/tenants/binance/`.
2. **Step 2:** Implement `scripts/tenant-cli.ts` for tenant scaffolding and validation.
3. **Step 3:** Implement `src/config/current-tenant.ts` and `src/hooks/use-current-tenant.ts`.
4. **Step 4:** Refactor `src/features/exchange-manager` to bind directly to the active tenant config and feature flags.
5. **Step 5:** Abstract `src/lib/auth` with Clerk adapter and Keycloak-ready interface.
6. **Step 6:** Run full validation suite (`bun run lint`, `bun run build`).
