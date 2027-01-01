# Zentrix Frontend Portal

White-label, multi-tenant rebate portal for broker and exchange users. Built with Next.js 16, React 19, TypeScript, and OpenNext for Cloudflare Workers. Tenant branding is selected at build time; browser requests use the same-origin Next.js BFF rather than calling backend services directly.

## Development

Requires Bun (see `package.json`).

```bash
bun install
bun run dev
```

Set `APP_TENANT` to scope local work to a tenant, for example `APP_TENANT=binance bun run dev`. Tenant settings and validation are available through `bun run tenant:list` and `bun run tenant:validate`. Copy `.env.example` to `.env.local` and configure the backend URL and tenant variables as needed.

Useful checks and builds:

```bash
bun run typecheck
bun run lint:strict
bun test
bun run verify
bun run build
```

`build` runs `i18n:check` first. Cloudflare development/deployment scripts are `bun run preview`, `bun run deploy:staging`, and `bun run deploy:production`.

## System flow

The App Router UI and feature services call same-origin `/api/*` routes. Those route handlers forward to `zentrix-backend-go` and manage authentication cookies server-side. `src/proxy.ts` handles route protection. OpenNext packages the app for Cloudflare Workers; separate tenant configuration is supplied at build/deploy time.

### Broker SSO login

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

### BFF gateway

```mermaid
flowchart TD
    subgraph Browser["Client (React 19 + TanStack Query v5)"]
        Pages["Dashboard Routes\noverview | trades | network |\nwallet | notifications | setting"]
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

### Tenant build and deploy

```mermaid
flowchart LR
    Env["Tenant Env Vars\n(APP_TENANT, NEXT_PUBLIC_*)"] --> Check["prebuild: bun run i18n:check"]
    Check --> Build["next build"]
    Build --> OpenNext["opennextjs-cloudflare build"]
    OpenNext --> Deploy["Cloudflare Workers\n(staging / production)"]
```

## Public Origin (`APP_ORIGIN`)

State-changing `/api` requests are accepted only from the app's own origin. In production builds they all fail with
`503 APP_ORIGIN_NOT_CONFIGURED` until the origin is set, and with `403` when it differs from the address in the browser.

- **Cloudflare:** set per environment in `wrangler.jsonc` (`env.<name>.vars.APP_ORIGIN`). The top-level block has none on purpose.
- **Docker:** a runtime variable, not a build argument: `docker run -e APP_ORIGIN=https://app.example.com -e BACKEND_API_URL=... <image>`.
  Use scheme, host and port exactly as in the browser, without a trailing path.
- **`bun run start` / `preview`:** production mode too, so set it to the local address, for example
  `APP_ORIGIN=http://localhost:3000 bun run start`, or put it in `.dev.vars` for `preview`.

## One address per broker (`TENANT_APP_ORIGIN`)

One deployment serves every broker. `APP_ORIGIN` belongs to the broker in `NEXT_PUBLIC_APP_TENANT`; any other broker signs in
on the address made from its code:

| Environment | Address | Set in |
| --- | --- | --- |
| production | `https://<code>-portal.zentrix.cash` | `wrangler.jsonc`, `TENANT_APP_ORIGIN` |
| staging | `https://<code>-staging.zentrix.cash` | `wrangler.jsonc`, `TENANT_APP_ORIGIN` |

- Adding a broker in the admin console is enough: no build, DNS record or server change.
- Needs one proxied DNS record in the `zentrix.cash` zone, once: type `AAAA`, name `*`, content `100::`.
- The backend builds the same address in `AUTH_SSO_TENANT_REDIRECT_URI`. Change both together.
- A request on a broker's address may only come from that same address, so brokers cannot act on each other's sessions.
- The pages look the same on every address; branding is still chosen at build time.

## Canonical docs

- [API gateway and client architecture](docs/api-architecture.md)
- [Product specification](docs/spec.md)
- [Design system](DESIGN.md)
