# Design Specification: Interactive Collapsible Affiliate Tree Directory

**Date:** 2026-08-23
**Status:** Approved
**Topic:** Replacing React Flow Node Diagram with Scalable Folder-Style Affiliate Tree Directory

---

## 1. Problem Statement & Motivation

Previously, the affiliate network hierarchy (`F0 -> F1 -> F2`) was visualized using a 2D canvas graph via `reactflow` (`TreeDiagram` & `CustomTreeNode`).

While visually appealing for small toy datasets (e.g., 3-5 nodes), this approach suffers from major usability and architectural issues at scale:
1. **Unusable at Scale:** When an affiliate network grows to dozens or hundreds of members/traders (IPs/Users), the 2D canvas becomes overcrowded, nodes shrink into unreadable micro-boxes, and users struggle to locate specific members.
2. **Heavy Dependency:** `reactflow` adds ~150KB to the client bundle and requires complex positioning math, drag/pan event handlers, and canvas resizing logic.
3. **No Filtering / Search:** Finding a specific member or trader requires manually panning across the canvas.

Replacing this with an **Interactive Collapsible Directory Tree (TreeView)** solves these issues, delivering clean hierarchy navigation, instant search, arbitrary depth scaling, and a lightweight bundle.

---

## 2. Architecture & Component Structure

### A. Remove Obsolete Components & Dependency
- Remove `src/features/exchange-manager/components/tree-diagram.tsx`.
- Remove `src/features/exchange-manager/components/custom-tree-node.tsx`.
- Remove `reactflow` dependency from `package.json`.

### B. New Components (`src/features/exchange-manager/components/`)
1. **`affiliate-tree-directory.tsx` (Container & Controller):**
   - Fetches tree data using `useQuery(['brokers', 'tree', brokerSlug], () => brokerService.getTree(brokerSlug))`.
   - Manages interactive states:
     - `searchQuery: string`: Filter tree items by name, email, or ID in real-time.
     - `expandedIds: Set<string>`: Tracks open/collapsed parent nodes.
     - `selectedNodeId: string | undefined`: Synchronized with parent & URL parameter.
   - Provides toolbar with search input, member counter, and `Expand All` / `Collapse All` triggers.
   - Renders tree hierarchy in a scrollable panel with responsive layout.

2. **`affiliate-tree-node.tsx` (Tree Item Renderer):**
   - Renders individual node rows with visual indentation and connecting guide lines.
   - Expand/Collapse chevron toggle button for parent nodes (`F0`, `F1`).
   - Iconography:
     - Folders (`Icons.folder`, `Icons.folderOpen`) for parent nodes (`F0`, `F1`).
     - User icon (`Icons.user`) for terminal trader nodes (`F2`).
   - Role badges with distinct semantic colors:
     - `F0`: Amber / Gold (`bg-amber-500/10 text-amber-500 border-amber-500/30`)
     - `F1`: Primary / Blue (`bg-primary/10 text-primary border-primary/30`)
     - `F2`: Emerald / Green (`bg-emerald-500/10 text-emerald-500 border-emerald-500/30`)
   - Member statistics metrics:
     - Trader child count badge (for F1: e.g. `12 Traders`)
     - Volume chip (e.g. `$120,450`)
     - Rebate rate badge (e.g. `40%`)
   - Selection highlighting (`bg-primary/10 border-primary/40 text-foreground`) when `node.id === selectedNodeId`.

### C. Integration in `TierParentView` (`tier-parent-view.tsx`)
Replace `<TreeDiagram />` in the left resizable panel with `<AffiliateTreeDirectory />`:
```tsx
<AffiliateTreeDirectory
  tier={tier}
  selectedExchangeId={selectedExchangeId}
  selectedNodeId={selectedNodeId}
  onSelectNode={onSelectNode}
/>
```

---

## 3. Data Flow & Interactivity

```mermaid
graph TD
    A[User types in Search or clicks Node] --> B[AffiliateTreeDirectory State]
    B --> C[Filters / Highlights Nodes]
    C --> D[User clicks Node item]
    D --> E[Calls onSelectNode node.id, node.label]
    E --> F[Updates URL Search Param ?node=id]
    F --> G[Right Panel Updates: LeftMetrics & TransactionTable]
```

---

## 4. Verification & Testing Criteria

1. **Unit Tests:** Run `bun test` to ensure all existing test suites pass.
2. **Build Validation:** Run `APP_TENANT=binance bun run build` to ensure type-checking and bundling pass with zero errors after `reactflow` removal.
3. **Interactive Verification:** Verify expanding, collapsing, searching, and selecting nodes correctly updates the URL search params and right-panel metrics.
