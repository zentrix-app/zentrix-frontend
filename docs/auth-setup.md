# Authentication Architecture & Setup Guide

This guide details the authentication architecture for the Zentrix Admin Dashboard, including the Unified Auth Abstraction Layer, Clerk setup instructions, metadata configuration, and the zero-refactor migration strategy for Keycloak OIDC.

---

## 1. Unified Auth Abstraction Layer (`src/lib/auth/`)

To prevent vendor lock-in and allow seamless switching between identity providers (e.g., Clerk, Keycloak OIDC, or custom OAuth servers), all client components interact with an abstracted authentication interface rather than directly importing provider SDKs.

### Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                 UI Components & Features                     │
│  (src/components/*, src/features/*, src/app/dashboard/*)    │
└──────────────────────────────┬──────────────────────────────┘
                               │
            Consumes: useAppUser(), useAppAuth()
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│            Unified Auth Abstraction Layer                   │
│                  (src/lib/auth/)                            │
│  - Standardized AuthUser model                              │
│  - Provider-agnostic hooks & helpers                        │
└──────────────────────────────┬──────────────────────────────┘
                               │
            Implements: Provider Adapter Layer
                               │
        ┌──────────────────────┴──────────────────────┐
        ▼                                             ▼
┌─────────────────────────────┐         ┌─────────────────────────────┐
│    Clerk Auth Adapter       │         │   Keycloak OIDC Adapter     │
│   (Current Implementation)  │         │     (Ready Architecture)    │
└─────────────────────────────┘         └─────────────────────────────┘
```

### Core Type Definitions (`src/lib/auth/types.ts`)

```typescript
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
```

### Consumption Hooks (`src/lib/auth/use-app-auth.ts`)

All UI components must import authentication hooks from `@/lib/auth`:

```typescript
import { useAppUser, useAppAuth } from '@/lib/auth';

export function UserProfileWidget() {
  const { user, isLoaded, isSignedIn } = useAppUser();
  const { signOut } = useAppAuth();

  if (!isLoaded) return <SkeletonLoader />;
  if (!isSignedIn || !user) return <SignInPrompt />;

  return (
    <div>
      <p>{user.name} ({user.email})</p>
      <span>Tier: {user.tier}</span>
      <button onClick={() => signOut()}>Sign Out</button>
    </div>
  );
}
```

- **`useAppUser()`**: Returns `{ user: AuthUser | null, isLoaded: boolean, isSignedIn: boolean }`.
- **`useAppAuth()`**: Returns `{ userId: string | null, signOut: () => Promise<void>, isLoaded: boolean }`.

### User Mapping Logic

The mapper function `mapClerkUserToAuthUser()` extracts standard profile attributes and normalizes metadata:

1. **Identity & Profile**: Maps user ID, primary email address, full name / first name, and avatar image URL.
2. **User Tier**: Reads `publicMetadata.tier` (defaults to `'F0'`).
3. **Linked Exchanges**: Maps exchange-specific accounts from `publicMetadata.linkedExchanges` and provides backwards compatibility for legacy top-level `referralCode` under `linkedExchanges.default`.

---

## 2. Clerk Setup & Configuration

Clerk currently powers authentication for local development and initial deployments.

### 1. Create a Clerk Application

1. Go to the [Clerk Dashboard](https://dashboard.clerk.com).
2. Create a new application (e.g., `Zentrix Admin`).
3. Select your desired authentication providers (Email, Google, GitHub, Web3 Webhook, etc.).

### 2. Configure Environment Variables

Add the following keys to `.env.local`:

```bash
# Clerk API Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Authentication Redirect Routes
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/auth/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/auth/sign-up"
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL="/dashboard/overview"
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL="/dashboard/overview"
```

### 3. User Metadata & Tier-based RBAC

This project uses Clerk's **Public Metadata** (`publicMetadata`) to store user tier hierarchy and exchange linking records client-side.

#### Available Tiers

- **`F0`** (Master IB / Country Manager) — Highest tier: full access to manage Sub-IBs (`F1`), traders (`F2`), commission rates, and global rebate pools.
- **`F1`** (Direct Sub-IB) — Mid tier: manages direct clients (`F2`) and customized rates.
- **`F2`** (Retail Client / Trader) — Base tier: views personal trading volume and claims rebates.

#### Setting User Metadata in Clerk Dashboard

To test different user tiers in development:

1. Navigate to **Users** in the Clerk Dashboard.
2. Select your test user.
3. Scroll down to the **Metadata** section.
4. Under **Public Metadata**, insert the following JSON block:

```json
{
  "tier": "F0",
  "referralCode": "REF_MASTER_01",
  "linkedExchanges": {
    "binance": {
      "isLinked": true,
      "exchangeUid": "88291039",
      "referralCode": "ZENTRIX_BN",
      "linkedAt": "2026-08-01T00:00:00Z"
    },
    "okx": {
      "isLinked": false
    }
  }
}
```

---

## 3. Multi-Tenant Auth Configuration

Each tenant definition in `src/tenants/<tenant_id>/config.ts` declares its authentication provider:

```typescript
// src/tenants/binance/config.ts
export const tenantConfig: TenantConfig = {
  id: 'binance',
  name: 'Zentrix Binance Portal',
  auth: {
    provider: 'clerk', // or 'keycloak'
    keycloak: {
      realm: 'zentrix-master',
      clientId: 'zentrix-binance-portal',
      authServerUrl: 'https://auth.zentrix.io'
    }
  },
  // ...
};
```

This configuration ensures build-time tenant isolation while declaring target identity provider settings.

---

## 4. Keycloak OIDC Migration Guide

The authentication abstraction layer guarantees that migrating from Clerk to Keycloak requires **zero refactoring** of UI components or page routes.

### Migration Strategy

1. **Zero UI Impact**: UI components only consume `useAppUser()` and `useAppAuth()` from `@/lib/auth`.
2. **Adapter Replacement**: Update `src/lib/auth/` to read session and user profile data from Keycloak OIDC tokens.
3. **Backend Consistency**: The backend API (`/api/v1/auth/login`) exchanges the identity token for application JWTs.

### Step-by-Step Migration Process

#### Step 1: Configure Keycloak Realm & Client

1. Create a Realm (e.g., `zentrix-master`).
2. Create an OpenID Connect Client with **Standard Flow (Authorization Code + PKCE)**.
3. Add Valid Redirect URIs:
   - Development: `http://localhost:3000/*`
   - Production: `https://*.zentrix.io/*`
4. Configure Token Mappers in Keycloak to include custom user attributes in the Access Token / ID Token:
   - `tier` (String) -> claim `tier`
   - `linked_exchanges` (JSON) -> claim `linkedExchanges`

#### Step 2: Implement Keycloak Adapter in `src/lib/auth/`

Create or swap the adapter implementation to map Keycloak session claims to `AuthUser`:

```typescript
// Keycloak claim mapper example
export function mapKeycloakUserToAuthUser(keycloakProfile: any): AuthUser | null {
  if (!keycloakProfile) return null;

  return {
    id: keycloakProfile.sub || keycloakProfile.id,
    email: keycloakProfile.email || '',
    name: keycloakProfile.name || keycloakProfile.preferred_username || 'User',
    avatarUrl: keycloakProfile.picture,
    tier: (keycloakProfile.tier as 'F0' | 'F1' | 'F2') || 'F0',
    linkedExchanges: keycloakProfile.linkedExchanges || {
      default: {
        isLinked: true,
        referralCode: keycloakProfile.referralCode
      }
    }
  };
}
```

#### Step 3: Update `src/lib/auth/use-app-auth.ts`

Switch the underlying hook implementation from `@clerk/nextjs` to the Keycloak provider / React OIDC client (e.g., `react-oidc-context` or `@react-keycloak/web`):

```typescript
'use client';

// Keycloak implementation example (replaces Clerk hooks)
export function useAppUser() {
  const auth = useKeycloakAuth(); // or custom OIDC hook
  const user = useMemo(() => mapKeycloakUserToAuthUser(auth.user?.profile), [auth.user]);

  return {
    user,
    isLoaded: !auth.isLoading,
    isSignedIn: !!auth.isAuthenticated
  };
}

export function useAppAuth() {
  const auth = useKeycloakAuth();

  return {
    userId: auth.user?.profile?.sub || null,
    signOut: () => auth.signoutRedirect(),
    isLoaded: !auth.isLoading
  };
}
```

#### Step 4: Backend Token Validation Cutover

In `src/lib/services/auth-service.ts`, ensure token exchange points to the Keycloak-validated endpoint:
- Clerk: `loginWithClerkToken(token)`
- Keycloak: `loginWithKeycloakToken(accessToken)`

---

## 5. Verification & Testing

Unit tests for the Auth Abstraction Layer are located in `tests/unit/auth-types.test.ts`.

Run tests using Bun:

```bash
bun test tests/unit/auth-types.test.ts
```

All test cases verify proper mapping of standard profile attributes, tier extraction, and `linkedExchanges` compatibility.
