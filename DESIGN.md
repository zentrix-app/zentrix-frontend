---
version: alpha
name: Zentrix Portal
description: Dark-by-default fintech portal with a light theme, for automated rebate/commission tracking. Tokens mirror src/styles/zentrix.css (--z-*) and src/styles/theme.css (shadcn aliases).
colors:
  bg: "#0A1117"
  side: "#0C151C"
  sunken: "#0E1820"
  surface: "#111C24"
  surface-2: "#182631"
  hover: "#15212B"
  line-soft: "#17252F"
  line: "#1E2F3A"
  line-2: "#2A3E4B"
  card-line: "#1B2B36"
  fg: "#EEF5F8"
  text-2: "#C3D1DA"
  muted: "#90A3B0"
  placeholder: "#6F8492"
  primary: "#00FF7F"
  on-primary: "#0A1117"
  up: "#00FF7F"
  down: "#FF6B8B"
  down-text: "#FFADBD"
  warn: "#FFC53D"
  warn-text: "#FFD970"
  info: "#5CB2FF"
  info-text: "#A3D3FF"
  badge: "#E0294F"
  exchange: "#FFCF00"
  on-exchange: "#141414"
  data-1: "#00FF7F"
  data-2: "#5CB2FF"
  data-3: "#9D8CFF"
  data-4: "#FFC53D"
  data-5: "#FF9B71"
  light-primary: "#007A32"
  light-on-primary: "#FFFFFF"
  light-placeholder: "#5F6E84"
rounded:
  sm: 12px
  md: 14px
  lg: 16px
  xl: 20px
spacing:
  unit: 4px
  header-height: 49px
typography:
  body-md: { fontFamily: Be Vietnam Pro, fontSize: 14px, fontWeight: 400, lineHeight: 1.5 }
  label-md: { fontFamily: Be Vietnam Pro, fontSize: 12px, fontWeight: 500, lineHeight: 1.4 }
  heading-md: { fontFamily: Be Vietnam Pro, fontSize: 18px, fontWeight: 600, lineHeight: 1.3 }
  display-md: { fontFamily: Be Vietnam Pro, fontSize: 30px, fontWeight: 700, lineHeight: 1.2 }
  display-lg: { fontFamily: Be Vietnam Pro, fontSize: 48px, fontWeight: 700, lineHeight: 1.15 }
  figure-md: { fontFamily: JetBrains Mono, fontSize: 14px, fontWeight: 500, lineHeight: 1.4 }
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
---

# Zentrix Portal

> **Status:** reverse-engineered from the shipped CSS on 2026-11-28. Token values are authoritative
> in `src/styles/zentrix.css` and `src/styles/theme.css`; this file must be updated in the same PR
> whenever either changes. Font families are authoritative in `src/components/themes/font.config.ts`;
> the font sizes and line heights above are indicative defaults, not extracted from CSS.

## Overview
Dark-by-default portal where affiliates (F0 exchange, F1 agents, F2 traders) track trades, commissions,
network trees and withdrawals. Tone: precise, calm, data-dense. Money and direction (up/down) are the
loudest signals on screen. Multi-tenant: `primary` is overridable per tenant via
`NEXT_PUBLIC_PRIMARY_COLOR` / `NEXT_PUBLIC_THEME_RADIUS`, so never hard-code the green in components.

## Colors
- **Primary (#00FF7F):** brand and the single main action per view; `on-primary` is mandatory text color on it.
- **Neutrals:** `bg` → `sunken` → `surface` → `surface-2` form the depth ladder; `line*` are hairlines.
- **Semantic:** `up` / `down` for PnL and direction, `warn`, `info`. Use the `*-text` variant for text on tinted soft backgrounds.
- **Data series:** `data-1..5` in order; `data-1` is always the brand green.
- **Exchange (#FFCF00):** reserved for exchange-owner (F0) identity only.
- **Dark theme:** the default for anyone who has not picked a theme, whatever the OS setting, and the `:root` token baseline.
- **Light theme:** opt-in via the theme toggle; overrides the baseline via `[data-theme='light']`. Primary shifts to `light-primary`, a darker shade derived from the tenant color, with white text (≥ 4.5:1). `up`, `down`, `warn`, `info` and `muted` are darker too, because they color text and figures. Set `--tenant-primary` only; never override `--primary` or `--z-primary` directly.
- Purple appears only inside `data-3` and avatar hues, never as a UI accent.

## Typography
- **Be Vietnam Pro** (400-800, latin + vietnamese subsets) is the UI font via `--font-sans`; Vietnamese diacritics must render correctly, so never swap in a latin-only font.
- **JetBrains Mono** (500, 700) via `--font-mono` for addresses, hashes, tickets and code-like identifiers.
- Numbers in tables and KPIs use the `num` utility (`tabular-nums`) so columns align.
- `display-lg` is for the auth screens only (32px on phones).
- The full 9-15 level type scale is not defined yet; add levels here when a screen needs one.

## Layout
4px base unit (`--spacing`). Sticky header at `--header-height`. Sidebar uses `side`. Content sits on `bg`;
grouped content sits on `surface` cards. Mobile-first PWA: bottom-safe-area aware, touch targets ≥ 44px.
Below 900px the sidebar is replaced by a one-row sticky header and a bottom tab bar. Below 700px the trade and
withdrawal tables become cards. Below 640px centered dialogs become bottom sheets.
On coarse pointers controls grow to 44px; small inline controls keep their size and use `TOUCH_TARGET`
(`src/lib/touch-target.ts`) to extend the tappable area. Below 768px split panels become list → detail.

## Elevation & Depth
Mostly tonal layering plus hairline borders. Two shadows only: `--z-elev` (cards) and `--z-pop`
(popovers/dialogs). No glow on non-primary elements.

## Shapes
Large soft radii (base `--radius: 1rem`). Do not mix sharp and rounded corners in one view.

## Components
Reuse `@/components/ui` (shadcn/Radix) and `@/components/zentrix` primitives first (AGENTS.md rule 12).
Icons only through `@/components/icons`. Forms only through `useAppForm`.

## Do's and Don'ts
- Do reference tokens through Tailwind utilities (`bg-card`, `text-muted-foreground`, `border-border`); no raw hex in components.
- Do keep WCAG AA contrast (4.5:1 body text) in both themes.
- Do show loading with skeletons that match final layout; show empty and error states for every data view.
- Don't create custom CSS classes (AGENTS.md rule 14); extend tokens instead.
- Don't use `primary` for more than one dominant action per screen.
- Don't encode meaning by color alone; pair `up`/`down` with sign or icon.
