---
type: project
created: 2026-07-18
updated: 2026-07-18
---

# Technical Decisions

- Component metadata uses SemVer while the toolkit release keeps CalVer.
- `manifest.json` and `manifest.lock.json` must remain synchronized with component frontmatter.
- Permanent dark mode design: Removed next-themes and theme switching toggle; dark tokens promoted to :root. Eliminated `.dark` class selector and `dark:` Tailwind variants; `:root` serves as the native dark baseline with `color-scheme: dark;` on `<html>` without requiring any theme class.
