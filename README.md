# Zentrix Admin Dashboard

> Production-ready White-Label Multi-Tenant Admin Dashboard built with Next.js 16 (App Router), Tailwind CSS v4, React 19, and TypeScript.

---

## 🚀 Overview & Multi-Tenant Architecture

Zentrix is engineered as a **White-Label, Multi-Tenant Platform** where each broker / crypto exchange partner runs on an independent domain with its own branding, color palette (OKLCH CSS variables), logos, and direct exchange management workflow.

### Key Capabilities

- **Independent Tenant Builds:** Build and deploy standalone bundles per exchange domain (e.g. `binance.zentrix.io`, `okx.zentrix.io`) with zero cross-tenant code or asset leakage.
- **Direct Exchange Flow:** The Exchange Manager page (`/dashboard/exchange-manager`) bypasses the selector and directly loads the current tenant's exchange details.
- **Native Go Auth (BFF):** Native Go Auth via Next.js 16 Route Handlers BFF and secure `httpOnly` cookies (`zentrix_access_token`, `zentrix_refresh_token`). Zero third-party auth vendor dependencies.

---

## 🛠️ Multi-Tenant CLI & Configuration Guide

Each exchange/tenant is defined in `src/tenants/<tenant_id>/`:

```text
src/tenants/
├── default/                 # Fallback / default tenant
│   ├── config.ts            # Brand, exchange, metadata config
│   ├── theme.css            # OKLCH color variables
│   └── assets/              # Logos and icons
├── binance/                 # Binance partner config
│   ├── config.ts
│   ├── theme.css
│   └── assets/
└── okx/                     # OKX partner config
    ├── config.ts
    ├── theme.css
    └── assets/
```

### 1. View Configured Tenants

To list all active tenants and their configuration status:

```bash
bun run tenant:list
```

### 2. Create a New Tenant

To scaffold a new tenant template (e.g., `bybit`):

```bash
bun run tenant:create bybit
```

This automatically generates:

- `src/tenants/bybit/config.ts` (Typed schema)
- `src/tenants/bybit/theme.css` (Color variables)
- `src/tenants/bybit/assets/` (Asset directory)

#### Core OKLCH Tokens (`theme.css`)

Every tenant defines design tokens in `theme.css` using the `oklch(L C H)` color format for both light (`:root`) and dark (`.dark`) modes:

| CSS Variable                   | Role / Usage                                                                  |
| :----------------------------- | :---------------------------------------------------------------------------- |
| `--primary`                    | Main brand accent color for primary buttons, active tabs, highlighted borders |
| `--primary-foreground`         | High-contrast text/icon color layered over `--primary`                        |
| `--ring`                       | Focus ring color for inputs, dropdowns, and interactive elements              |
| `--sidebar-primary`            | Accent color for active navigation items in the sidebar                       |
| `--sidebar-primary-foreground` | Text and icon color for active sidebar items                                  |

After creating, register the tenant in `src/config/current-tenant.ts` under `TENANTS_MAP`.

### 3. Validate Tenant Configurations

To verify that all tenant configurations satisfy the TypeScript schema:

```bash
bun run tenant:validate
```

---

## 💻 Development & Build Workflows

### Running Local Development by Tenant

Run the development server scoped to a specific exchange configuration:

```bash
# Default tenant
bun run dev

# Run as Binance tenant
APP_TENANT=binance bun run dev

# Run as OKX tenant
APP_TENANT=okx bun run dev
```

### Building Standalone Production Bundles

Build an isolated production artifact for each exchange domain:

```bash
# Production build for default domain
APP_TENANT=default bun run build

# Production build for binance.zentrix.io
APP_TENANT=binance bun run build

# Production build for okx.zentrix.io
APP_TENANT=okx bun run build
```

---

## 🔐 Authentication Architecture

The application uses an **Auth Abstraction Layer** at `src/lib/auth/`:

- **`useAppUser()`**: Returns unified `AuthUser` data (email, tier, linked exchanges metadata).
- **`useAppAuth()`**: Returns user ID and `signOut` helper.
- **Native Go Auth Integration**: Authentication runs via Next.js Route Handlers BFF with secure `httpOnly` cookies (`zentrix_access_token`). The UI layer remains fully decoupled from specific auth providers through the `AuthUser` abstraction.

---

## 📦 Project Tech Stack

- **Framework:** Next.js 16 (App Router with Turbopack)
- **UI & Styling:** Tailwind CSS v4, shadcn/ui (New York style, OKLCH variables)
- **State Management:** TanStack React Query v5, Nuqs, Zustand
- **Forms & Validation:** TanStack Form, Zod
- **Testing:** Bun Test (`bun test`)
- **Package Manager:** Bun

---

## 📜 Available Scripts

| Command                         | Description                                              |
| ------------------------------- | -------------------------------------------------------- |
| `bun run dev`                   | Start development server                                 |
| `APP_TENANT=<id> bun run dev`   | Start dev server for a specific tenant                   |
| `bun run build`                 | Build Next.js production bundle                          |
| `APP_TENANT=<id> bun run build` | Build standalone production bundle for a specific tenant |
| `bun run tenant:list`           | List all registered tenants                              |
| `bun run tenant:create <id>`    | Scaffold a new tenant folder with template files         |
| `bun run tenant:validate`       | Validate all tenant schemas                              |
| `bun test`                      | Run unit tests suite (124+ unit tests)                   |
| `bun run typecheck`             | Run TypeScript compiler type checking                    |
| `bun run lint`                  | Run oxlint code linter                                   |
| `bun run lint:strict`           | Run linter denying any warnings                          |
| `bun run format`                | Format code with oxfmt (`src`, `tests`)                  |
| `bun run format:check`          | Check code formatting with oxfmt                         |
| `bun run deploy:staging`        | Build & Deploy OpenNext bundle to Cloudflare Staging     |
| `bun run deploy:production`     | Build & Deploy OpenNext bundle to Cloudflare Production  |
