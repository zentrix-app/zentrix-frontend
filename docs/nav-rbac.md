# Navigation RBAC System

## Overview

This document explains the client-side Role-Based Access Control (RBAC) system for navigation items and sidebar groups.

**Key Insight**: Client-side navigation visibility is a UX layer, not a security boundary. We filter navigation items instantly using the unified `useAppUser()` hook from `@/lib/auth` to deliver instant rendering with zero UI flash and zero network latency. Backend APIs and smart contracts enforce true authorization.

---

## 1. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                       Auth Layer                            │
│        (Native Go Auth / Keycloak via useAppUser())         │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼ AuthUser (tier: 'F0'|'F1'|'F2')
┌─────────────────────────────────────────────────────────────┐
│                   RBAC Filtering Hook                       │
│     useFilteredNavGroups() / useFilteredNavItems()          │
│                    (src/hooks/use-nav.ts)                   │
└──────────────────────────────┬──────────────────────────────┘
                               │
                               ▼ Filtered Navigation Tree
┌─────────────────────────────────────────────────────────────┐
│                     UI Components                           │
│           (AppSidebar, Header Nav, Cmd+K Bar)               │
└─────────────────────────────────────────────────────────────┘
```

### Core Modules

1. **`src/lib/auth/` (`useAppUser`)** — Unified authentication hook returning the current `AuthUser` with `tier` metadata (`'F0'`, `'F1'`, `'F2'`).
2. **`src/config/nav-config.ts`** — Navigation item tree and permission constraints defined via `NavItem` and `PermissionCheck`.
3. **`src/hooks/use-nav.ts`** — Client-side filtering hooks (`useFilteredNavGroups`, `useFilteredNavItems`).

---

## 2. User Tiers & Permission Mapping

The system categorizes users into three hierarchical tiers:

- **F0 (Master IB / Community Manager)** — Highest tier with administrative permissions across all downstream branches.
- **F1 (Direct Sub-IB)** — Mid tier managing sub-brokers and direct retail trader rates.
- **F2 (Retail Trader / Client)** — Default tier for standard clients viewing their own trading volume and rebates.

### Deterministic Permission Matrix

Permissions are mapped deterministically based on tier in `src/hooks/use-nav.ts`:

```typescript
const TIER_PERMISSIONS: Record<string, string[]> = {
  F0: [
    'f0:set_rate_f1',
    'f0:view_f1_list',
    'f0:view_f1_volumes',
    'f0:view_f2_list',
    'f0:view_f2_volumes'
  ],
  F1: ['f1:set_rate_f2', 'f1:view_f2_list', 'f1:view_f2_volumes'],
  F2: ['f2:view_own_volume']
};
```

---

## 3. Navigation Configuration (`src/config/nav-config.ts`)

Navigation items are structured into `NavGroup` lists. Items can specify access constraints using the `access` property:

```typescript
export interface PermissionCheck {
  permission?: string;
  role?: string; // Tier requirement ('F0', 'F1', 'F2')
  plan?: string;
  feature?: string;
}

export interface NavItem {
  title: string;
  titleKey?: string;
  url: string;
  icon?: keyof typeof Icons;
  items?: NavItem[];
  access?: PermissionCheck;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}
```

### Configuration Examples

```typescript
export const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      {
        title: 'Dashboard',
        titleKey: 'dashboard',
        url: '/dashboard/overview',
        icon: 'dashboard'
        // Public to all authenticated users
      },
      {
        title: 'Sub-IB Management',
        titleKey: 'subIbManagement',
        url: '/dashboard/sub-ib',
        icon: 'users',
        access: {
          role: 'F0' // Only visible to Master IB (F0)
        }
      },
      {
        title: 'Commission Rates',
        titleKey: 'commissionRates',
        url: '/dashboard/rebate/rates',
        icon: 'settings',
        access: {
          permission: 'f1:set_rate_f2' // Visible to users with this permission (F0, F1)
        }
      }
    ]
  }
];
```

---

## 4. Hook Usage in UI Components

To render navigation items in the sidebar or command bar, use `useFilteredNavGroups()`:

```tsx
'use client';

import { useFilteredNavGroups } from '@/hooks/use-nav';
import { navGroups } from '@/config/nav-config';
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton
} from '@/components/ui/sidebar';

export function AppSidebarNav() {
  const filteredGroups = useFilteredNavGroups(navGroups);

  return (
    <div>
      {filteredGroups.map((group) => (
        <SidebarGroup key={group.label}>
          <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
          <SidebarMenu>
            {group.items.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton asChild>
                  <a href={item.url}>
                    <span>{item.title}</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      ))}
    </div>
  );
}
```

### Filtering Behavior

- **Recursive Child Filtering**: If a parent item contains nested sub-items (`item.items`), `useFilteredNavItems()` recursively evaluates permissions for all children.
- **Empty Group Pruning**: Groups that have zero accessible items for the current user are automatically excluded from the returned array.
- **Fallback Tier**: If a user's metadata does not contain a tier, the system defaults safely to `F2`.

---

## 5. Security & Best Practices

1. **UX vs. Security**: Navigation filtering ensures users only see relevant menu items for their tier. Never rely solely on client-side filtering for protecting sensitive data.
2. **Server-Side Enforcement**: All API routes (`/api/v1/...`) and smart contract interactions must independently authenticate the user and verify their tier/permissions.
3. **Provider Agnostic**: Always access user data through the Auth Abstraction layer (`useAppUser()`) rather than importing direct SDK hooks from third-party auth vendors.
