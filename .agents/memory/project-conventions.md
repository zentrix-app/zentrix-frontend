---
type: project
created: 2026-05-25
updated: 2026-08-23
---

# Project Conventions

## Git Workflow
- Always create a new dedicated branch for major code changes (`feature/*` or `fix/*`).
- Commit messages follow Conventional Commits format (`feat:`, `fix:`, `docs:`, `refactor:`).

## TypeScript & Code Quality
- Strict mode enabled (`tsconfig.json`).
- Explicit return types for public functions and service methods.
- Use interface for object definitions and type for unions/primitives.
- Always use `@/*` alias for internal imports.

## Icons System
- All icons MUST be imported from `@/components/icons` (e.g. `Icons.dashboard`, `Icons.settings`).
- NEVER import directly from `@tabler/icons-react` or other icon libraries.

## Styling & Themes
- Tailwind CSS v4 using OKLCH color variables (`--primary`, `--ring`, etc.).
- Always use the `cn()` utility from `@/lib/utils` for class merging.
- Tenant themes are located in `src/tenants/<tenant_id>/theme.css`.

## Tenant CLI Tooling
- `bun run tenant:list` to view registered tenants.
- `bun run tenant:create <id>` to scaffold new broker configurations.
- `bun run tenant:validate` to type-check all tenant schemas.
