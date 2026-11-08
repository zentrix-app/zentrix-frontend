# Multi-Tenant OKLCH Theming

This document explains the **Tailwind CSS v4 OKLCH Tenant Theming** architecture used in the application.

Rather than relying on runtime theme switcher stylesheets, our multi-tenant white-label architecture isolates branding and visual themes per tenant inside `src/tenants/<tenant_id>/theme.css`.

---

## 1. Architecture Overview

Each tenant represents a partner broker or white-label instance with its own distinct brand identity and color palette.

```
src/tenants/
├── default/
│   ├── config.ts          # Tenant brand & exchange configuration
│   ├── theme.css          # OKLCH color design tokens
│   └── assets/            # Logos & icons
├── binance/
│   ├── config.ts
│   ├── theme.css          # Binance Yellow palette
│   └── assets/
└── okx/
    ├── config.ts
    ├── theme.css          # OKX Emerald Green palette
    └── assets/
```

### Key Principles

1. **Tailwind CSS v4 & OKLCH**: All theme colors are defined using CSS custom properties with the modern `oklch()` color space for perceptually uniform lightness and vibrant chroma across displays.
2. **Build & Environment Isolation**: Themes are selected at build time or development time using `APP_TENANT=<id>` or `NEXT_PUBLIC_APP_TENANT=<id>`.
3. **Zero Runtime Overhead**: No bloated CSS bundles or theme-switching lag; only the active tenant's palette is loaded.

---

## 2. OKLCH Design Tokens

OKLCH colors follow the format `oklch(L C H)`:

- **L (Lightness)**: `0` (pure black) to `1` (pure white)
- **C (Chroma)**: `0` (grayscale) to `~0.4` (maximum saturation)
- **H (Hue)**: `0` to `360` (color wheel angle in degrees)

### Core Token Mapping

Every tenant `theme.css` must define token variables for both light mode (`:root`) and dark mode (`.dark`):

| CSS Variable                   | Role / Usage                                                                      |
| :----------------------------- | :-------------------------------------------------------------------------------- |
| `--primary`                    | Main brand accent color for primary buttons, active tabs, and highlighted borders |
| `--primary-foreground`         | High-contrast text/icon color layered over `--primary`                            |
| `--ring`                       | Focus ring color for inputs, dropdowns, and interactive elements                  |
| `--sidebar-primary`            | Accent color for active navigation items in the sidebar                           |
| `--sidebar-primary-foreground` | Text and icon color for active sidebar items                                      |

### Example Tenant Theme Files

#### Default Tenant (`src/tenants/default/theme.css`)

```css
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

#### Binance Tenant (`src/tenants/binance/theme.css`)

```css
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

#### OKX Tenant (`src/tenants/okx/theme.css`)

```css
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

---

## 3. Creating & Managing Tenant Themes

We provide dedicated CLI tooling to streamline tenant creation and validation.

### Step 1: Generate Tenant Template

Run the creation command with your desired tenant identifier:

```bash
bun run tenant:create bybit
```

This scaffolds:

- `src/tenants/bybit/config.ts` — Brand metadata, exchange specs, and auth settings.
- `src/tenants/bybit/theme.css` — OKLCH palette templates.
- `src/tenants/bybit/assets/` — Placeholder logo and icon directory.

### Step 2: Customize the OKLCH Palette

Open `src/tenants/bybit/theme.css` and adjust the OKLCH color variables to match the partner's brand guidelines for both light and dark modes.

### Step 3: Register in Tenant Map

Import and register the new configuration in `src/config/current-tenant.ts`:

```typescript
import { bybitConfig } from '@/tenants/bybit/config';

export const TENANTS_MAP: Record<string, TenantConfig> = {
  default: defaultConfig,
  binance: binanceConfig,
  okx: okxConfig,
  bybit: bybitConfig
};
```

### Step 4: Validate Tenant Configurations

Verify that all tenant configurations conform to the `TenantConfig` schema:

```bash
bun run tenant:validate
```

To view all registered tenants in the terminal:

```bash
bun run tenant:list
```

---

## 4. Selecting Tenant Themes for Dev & Build

Tenant themes are selected using environment variables:

```bash
# Run local development server with Binance theme
APP_TENANT=binance bun run dev

# Run local development server with OKX theme
APP_TENANT=okx bun run dev

# Build production bundle for Bybit tenant
APP_TENANT=bybit bun run build
```

If neither `APP_TENANT` nor `NEXT_PUBLIC_APP_TENANT` is specified, the application defaults to the `default` tenant theme.

---

## 5. Best Practices

1. **Contrast Compliance**: Ensure `--primary-foreground` has sufficient WCAG contrast against `--primary` (use light text on dark colors, dark text on light colors like yellow).
2. **Synchronize Dark Mode**: Always configure corresponding dark mode values under `.dark` so custom themes integrate cleanly with `next-themes`.
3. **No Direct Hardcoding**: Always use Tailwind semantic classes (`bg-primary`, `text-primary-foreground`, `ring-ring`, `bg-sidebar-primary`) in UI components rather than raw hex/rgb values.
