# Setup Cloudflare Deployment (OpenNext + Workers)

## Goal
Configure production deployment for Zentrix Admin Dashboard to Cloudflare Workers using the officially recommended `@opennextjs/cloudflare` adapter.

## Tasks
- [x] Task 1: Create git branch `feat/setup-deploy-cloudflare` → Verify: `git branch --show-current` outputs `feat/setup-deploy-cloudflare`
- [x] Task 2: Install dependencies `@opennextjs/cloudflare` and `wrangler` → Verify: `package.json` contains dependencies and bun lockfile updates cleanly
- [x] Task 3: Create `wrangler.jsonc` and `open-next.config.ts` → Verify: Worker config matches Cloudflare standards with `nodejs_compat` and asset binding
- [x] Task 4: Add static asset cache rules in `public/_headers`, `.dev.vars`, and update `.gitignore` → Verify: `public/_headers` exists and `.gitignore` includes `.open-next`
- [x] Task 5: Add Cloudflare scripts to `package.json` and dev helper in `next.config.ts` → Verify: `preview`, `deploy`, `upload`, `cf-typegen` scripts available
- [x] Task 6: Build and verify OpenNext worker bundle → Verify: `bun run build` and `bunx opennextjs-cloudflare build` succeed without errors

## Done When
- [x] App builds cleanly with Next.js Turbopack and OpenNext Cloudflare adapter
- [x] Worker bundle `.open-next/worker.js` and assets `.open-next/assets` are generated
- [x] Cloudflare deployment scripts and configuration files are ready for CI/CD or CLI deployment

## Notes
- Cloudflare officially recommends `@opennextjs/cloudflare` for Next.js App Router on Cloudflare Workers.
- Next.js 16 uses Node.js compatibility (`nodejs_compat` flag with compatibility date `2024-12-30` or later).
