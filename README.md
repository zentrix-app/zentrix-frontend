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

## 🛠️ Dynamic White-Label & Multi-Tenant Architecture

The system operates from a **single dynamic source of truth**:
- **Default (Unassigned):** Completely defaults to **Zentrix** brand, logo, and theme tokens.
- **Dynamic Exchange Mode:** Can dynamically follow any trading partner/exchange by supplying environment variables during build or deployment, with zero static record mapping required.

### 1. View Active Dynamic Configuration

To inspect the current active tenant and exchange status:

```bash
bun run tenant:list
```

### 2. Configure an Exchange Instance

To configure the portal for an exchange (e.g. `bybit`, `binance`, `okx`), configure the environment variables in `.env.local` or your deployment platform:

```env
# Exchange identifier & names
NEXT_PUBLIC_APP_TENANT="bybit"
NEXT_PUBLIC_EXCHANGE_NAME="Bybit"
NEXT_PUBLIC_APP_NAME="Zentrix Bybit"

# Brand theme accent (OKLCH color format)
NEXT_PUBLIC_PRIMARY_COLOR="oklch(0.6509 0.1283 170.4258)"
```

#### Core OKLCH Tokens (`theme` property)

The theme accent dynamically injects into the root CSS variables:

| Token Property      | Role / Usage                                                                  |
| :------------------ | :---------------------------------------------------------------------------- |
| `primaryColor`      | Main brand accent color for primary buttons, active tabs, highlighted borders |
| `primaryForeground` | High-contrast text/icon color layered over `--primary`                        |

### 3. Validate Tenant Configurations

To verify that the default and resolved configurations satisfy the TypeScript schema:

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
| `bun run tenant:list`           | Show active dynamic tenant and exchange status           |
| `bun run tenant:create <id>`    | Show configuration help for an exchange                  |
| `bun run tenant:validate`       | Validate tenant schema configurations                    |
| `bun test`                      | Run unit tests suite (124+ unit tests)                   |
| `bun run typecheck`             | Run TypeScript compiler type checking                    |
| `bun run lint`                  | Run oxlint code linter                                   |
| `bun run lint:strict`           | Run linter denying any warnings                          |
| `bun run format`                | Format code with oxfmt (`src`, `tests`)                  |
| `bun run format:check`          | Check code formatting with oxfmt                         |
| `bun run deploy:staging`        | Build & Deploy OpenNext bundle to Cloudflare Staging     |
| `bun run deploy:production`     | Build & Deploy OpenNext bundle to Cloudflare Production  |
