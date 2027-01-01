# Memory Index

## Project
- [project] Dedicated branch workflow for major code changes (feature/*, fix/*) → project-conventions.md
- [project] Feature-based structure in src/features/ with Server Components by default → project-conventions.md
- [project] Route protection & middleware logic exclusively in src/proxy.ts (no middleware.ts) → project-conventions.md
- [project] Prioritize TypeScript enum over plain union types & prefer Map/lookup dictionaries → project-conventions.md
- [project] 100% Tailwind CSS utilities without custom classes & cn() merging → project-conventions.md
- [project] Centralized icons via Icons from @/components/icons (no direct imports) → project-conventions.md
- [project] Forms use TanStack Form via useAppForm from @/components/ui/tanstack-form → project-conventions.md
- [project] Service-layer data flow: types.ts → service.ts → queries.ts (TanStack Query) → project-conventions.md
- [project] Maximize UI reuse in @/components/ui/ & PageContainer for headers → project-conventions.md
- [project] Dual Dark/Light theme, light by default, with native View Transitions circular ripple & anti-FOUC → tech-decisions.md
- [project] Core stack: Next.js 16, React 19, Bun, OpenNext Cloudflare & Oxlint → tech-decisions.md
- [project] Architecture refactor: i18n Domain Namespaces, Centralized Tenant Registry, Pragmatic Flat Feature Structure → tech-decisions.md
- [project] Developer scripts toolkit: bun run verify, i18n:check, tenant:env, tenant-aware icons:generate → tech-decisions.md
- [project] Auth screens: large headline + one button over tonal Z mark, no sign-up page, SSO errors and retry inline → tech-decisions.md
