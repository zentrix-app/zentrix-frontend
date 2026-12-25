# Zentrix Frontend Portal

> Production-ready White-Label Multi-Tenant Rebate Portal built with Next.js 16 (App Router), React 19, Tailwind CSS v4, TypeScript, and OpenNext for Cloudflare Workers.

---

## Overview & Multi-Tenant Architecture

Zentrix is engineered as a **White-Label, Multi-Tenant Platform** where each broker / exchange partner runs on an independent domain with its own branding, OKLCH color palette, logo, and direct exchange management workflow.

### Key Capabilities

- **Independent Tenant Builds:** Build and deploy standalone Cloudflare Workers bundles per exchange domain (e.g. `binance.zentrix.io`, `okx.zentrix.io`) with zero cross-tenant asset leakage.
- **Direct Exchange Flow:** `/dashboard/exchange-manager` loads the active tenant's exchange configuration directly.
- **Native Go Auth (BFF):** Authentication runs through Next.js 16 Route Handlers (`src/app/api/auth/*`) using secure `httpOnly` cookies (`zentrix_access_token`, `zentrix_refresh_token`) and `src/proxy.ts` route protection.
- **PWA & i18n:** Manifest/service worker support and `next-intl` (`en` / `vi`) verified on every build (`i18n:check`).

---

## Architecture & Operational Flows

### 1. End-User OIDC Broker SSO Login & Session Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Trader / Agent
    participant Browser as Browser UI
    participant BFF as Next.js BFF (/api/auth/*)
    participant Broker as Broker OIDC IdP (zentrix-broker)
    participant GoBE as zentrix-backend-go (:8080)

    User->>Browser: Click Sign In (/auth/sign-in)
    Browser->>BFF: Initiate SSO authorize request
    BFF->>GoBE: /api/v1/auth/sso/authorize
    GoBE-->>Browser: Redirect to Broker OIDC /authorize (Auth Code + PKCE)
    User->>Broker: Authenticate broker account
    Broker-->>Browser: Redirect /auth/sso/callback?code=...&state=...
    Browser->>BFF: Exchange authorization code
    BFF->>GoBE: /api/v1/auth/sso/callback
    GoBE-->>BFF: RS256 access_token & refresh_token
    BFF-->>Browser: Set httpOnly cookies & redirect /dashboard/overview
```

### 2. Two-Tier BFF Gateway & Client Data Layer

Browser code talks only to same-origin `/api/*` endpoints. Server-side handlers forward requests to `zentrix-backend-go` (`SERVICE_CONFIGS` in `src/lib/gateway/constants.ts`) and keep upstream URLs/API keys off the client.

```mermaid
flowchart TD
    subgraph Browser["Client (React 19 + TanStack Query v5)"]
        Pages["Dashboard Routes\noverview | trades | network |\nwallet | exchange-manager |\nnotifications | setting"]
        Services["Feature Services\nsrc/features/*/"]
        Pages --> Services
    end

    subgraph BFF["Next.js 16 BFF Proxy (src/app/api/)"]
        AuthAPI["/api/auth/[...path]"]
        WalletAPI["/api/wallet/[...path]"]
        PayoutAPI["/api/payout/[...path]"]
        AnalyticsAPI["/api/analytics/[...path]"]
        NotiAPI["/api/notifications (+ [...path])\nAggregation & copy mapping"]
        AiAPI["/api/ai/[...path]"]
    end

    subgraph Upstream["zentrix-backend-go (:8080)"]
        AuthSvc["/api/v1/auth"]
        WalletSvc["/api/v1/wallet"]
        PayoutSvc["/api/v1/payouts"]
        AnalyticsSvc["/api/v1/analytics"]
        NotiSvc["/api/v1/notifications"]
        AiSvc["/api/v1/ai"]
    end

    Services --> AuthAPI & WalletAPI & PayoutAPI & AnalyticsAPI & NotiAPI & AiAPI
    AuthAPI --> AuthSvc
    WalletAPI --> WalletSvc
    PayoutAPI --> PayoutSvc
    AnalyticsAPI --> AnalyticsSvc
    NotiAPI --> NotiSvc
    AiAPI --> AiSvc
```

### 3. White-Label Build & Cloudflare Edge Deployment

```mermaid
flowchart LR
    Env["Tenant Env Vars\n(APP_TENANT, NEXT_PUBLIC_*)"] --> Check["prebuild: bun run i18n:check"]
    Check --> Build["next build"]
    Build --> OpenNext["opennextjs-cloudflare build"]
    OpenNext --> Deploy["Cloudflare Workers\n(staging / production)"]
```

---

## Dynamic White-Label Configuration

The portal operates from a **single dynamic source of truth**:
- **Default (Unassigned):** Uses **Zentrix** branding, logo, and theme tokens.
- **Dynamic Exchange Mode:** Supply environment variables at build/deploy time to brand the bundle for any partner exchange.

```bash
# Inspect active tenant resolution
bun run tenant:list

# Validate tenant schema configurations
bun run tenant:validate
```

Example `.env.local`:

```env
NEXT_PUBLIC_APP_TENANT="bybit"
NEXT_PUBLIC_EXCHANGE_NAME="Bybit"
NEXT_PUBLIC_APP_NAME="Zentrix Bybit"
NEXT_PUBLIC_PRIMARY_COLOR="#00FF7F"
BACKEND_API_URL="http://localhost:8080"
```

| Token Property | Role / Usage |
|---|---|
| `primaryColor` | Main brand accent for primary buttons, active tabs, and highlighted borders |
| `primaryForeground` | High-contrast text/icon color layered over `--primary` |

---

## Routes & Project Structure

- **Auth routes:** `/auth/sign-in`, `/auth/sign-up`, `/auth/sso/callback`
- **Dashboard routes:** `/dashboard/overview`, `/dashboard/trades`, `/dashboard/trades/[ticket]`, `/dashboard/network`, `/dashboard/wallet`, `/dashboard/exchange-manager`, `/dashboard/notifications`, `/dashboard/setting`
- **BFF API routes:** `/api/auth/[...path]`, `/api/wallet/[...path]`, `/api/payout/[...path]`, `/api/analytics/[...path]`, `/api/notifications` & `/api/notifications/[...path]`, `/api/ai/[...path]`

```text
src/
├── proxy.ts                # Next.js 16 route protection & session handling
├── app/                    # App Router pages (auth, dashboard, offline) & BFF api/
├── config/                 # Tenant resolver, routes, nav-config, theme config
├── features/               # auth, cashflow-agent, exchange-manager, home, network, notifications, payout, settings-center, trades, wallet-center
├── components/             # Shared UI primitives & layout components
├── hooks/                  # Theme, tenant, mobile, nav, PWA install hooks
├── i18n/ & locales/        # next-intl setup (en / vi)
└── lib/                    # auth, gateway, proxy, services, tree helpers, query client
tests/                      # Unit tests (bun test) & Playwright E2E smoke tests
scripts/                    # tenant-cli, i18n-check, generate-pwa-icons, capture-screenshots
```

---

## Development & Build Workflows

```bash
# Default tenant
bun run dev

# Scoped to a specific tenant
APP_TENANT=binance bun run dev
APP_TENANT=okx bun run build

# Full local verification pipeline
bun run verify
```

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack), React 19, TypeScript
- **UI & Styling:** Tailwind CSS v4, Radix UI / shadcn/ui (OKLCH variables), GSAP
- **Data & Forms:** TanStack React Query v5, TanStack Form, Nuqs, Zustand, Zod
- **Deployment:** `@opennextjs/cloudflare` + Wrangler (Cloudflare Workers)
- **Quality & Testing:** Bun Test, Playwright E2E, `oxlint`, `oxfmt`, `knip`

---

## Available Scripts

| Command | Description |
|---|---|
| `bun run dev` | Start development server |
| `bun run build` | Run `i18n:check` (`prebuild`) and build Next.js production bundle |
| `bun run start` | Start Node production server |
| `bun test` | Run unit test suite |
| `bun run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `bun run lint` / `lint:strict` | Run `oxlint` (or deny warnings) |
| `bun run format` / `format:check` | Format or verify formatting with `oxfmt` (`src`, `tests`) |
| `bun run i18n:check` | Validate `en` / `vi` locale key parity |
| `bun run deadcode` | Run `knip` unused file/export analysis |
| `bun run verify` | Run `typecheck`, `lint:strict`, `format:check`, `test`, `i18n:check`, and `deadcode` |
| `bun run tenant:list` / `create` / `env` / `validate` | Manage & validate dynamic tenant configs |
| `bun run icons:generate` | Generate PWA icons |
| `bun run screenshots:capture` | Capture UI screenshots |
| `bun run preview` | Build & preview OpenNext bundle locally |
| `bun run deploy:staging` / `deploy:production` | Build & deploy OpenNext bundle to Cloudflare |
| `bun run deploy --env <name>` / `upload --env <name>` | Same for one environment; refused without `--env` |
| `bun run cf-typegen` | Generate Cloudflare Worker binding types |

---

## Public Origin (`APP_ORIGIN`)

State-changing `/api` requests are accepted only from the app's own origin. In production builds they all fail with
`503 APP_ORIGIN_NOT_CONFIGURED` until the origin is set, and with `403` when it differs from the address in the browser.

- **Cloudflare:** set per environment in `wrangler.jsonc` (`env.<name>.vars.APP_ORIGIN`). The top-level block has none on purpose.
- **Docker:** a runtime variable, not a build argument: `docker run -e APP_ORIGIN=https://app.example.com -e BACKEND_API_URL=... <image>`.
  Use scheme, host and port exactly as in the browser, without a trailing path.
- **`bun run start` / `preview`:** production mode too, so set it to the local address, for example
  `APP_ORIGIN=http://localhost:3000 bun run start`, or put it in `.dev.vars` for `preview`.

---

## CI/CD & Related Documentation

- **Workflows:** `.github/workflows/ci.yml`, `deploy-cloudflare.yml`, `merge-forward-feat.yml`, `merge-forward-reusable.yml`
- [API Gateway & Client Service Architecture](docs/api-architecture.md)
- [Product Spec](docs/spec.md)
- [Design System](DESIGN.md)
