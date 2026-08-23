# Affiliate Tree Directory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the legacy 2D React Flow canvas graph with an interactive, scalable, collapsible Affiliate Tree Directory (TreeView) component with search, node expansion, role badges, and direct selection filtering.

**Architecture:** A hierarchical folder-style tree structure (`AffiliateTreeDirectory` + `AffiliateTreeNode`) rendering relational nodes (`F0 -> F1 -> F2`) with real-time search filtering, expand/collapse toggling, and URL search param synchronization (`?node=<id>`), completely removing `reactflow` to reduce client bundle size by ~150KB.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Bun, Tailwind CSS v4, Lucide/Tabler Icons.

## Global Constraints
- Clean, responsive file-tree layout with indentation guides and role-specific semantic badges.
- Full removal of `reactflow` dependency from `package.json`.
- `bun test` and `APP_TENANT=binance bun run build` must succeed with zero errors.

---

### Task 1: Create AffiliateTreeNode and AffiliateTreeDirectory Components

**Files:**
- Create: `src/features/exchange-manager/components/affiliate-tree-node.tsx`
- Create: `src/features/exchange-manager/components/affiliate-tree-directory.tsx`

**Interfaces:**
- Consumes: `TreeNode` from `@/lib/services/broker.service`
- Produces: `<AffiliateTreeDirectory tier={tier} selectedExchangeId={id} selectedNodeId={id} onSelectNode={fn} />`

- [ ] **Step 1: Create `src/features/exchange-manager/components/affiliate-tree-node.tsx`**

```tsx
'use client';

import React from 'react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { TreeNode } from '@/lib/services/broker.service';

interface AffiliateTreeNodeProps {
  node: TreeNode;
  level: number;
  isExpanded: boolean;
  isSelected: boolean;
  hasChildren: boolean;
  childCount?: number;
  onToggleExpand: (nodeId: string) => void;
  onSelectNode: (nodeId: string, label: string) => void;
}

export function AffiliateTreeNode({
  node,
  level,
  isExpanded,
  isSelected,
  hasChildren,
  childCount = 0,
  onToggleExpand,
  onSelectNode
}: AffiliateTreeNodeProps) {
  const getTierBadgeStyle = (tier: string) => {
    switch (tier) {
      case 'F0':
        return 'bg-amber-500/15 text-amber-500 border-amber-500/30';
      case 'F1':
        return 'bg-primary/15 text-primary border-primary/30';
      case 'F2':
        return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getTierIcon = (tier: string, isExpanded: boolean) => {
    if (tier === 'F0' || tier === 'F1') {
      return isExpanded ? (
        <Icons.folderOpen className='size-4 text-primary shrink-0' />
      ) : (
        <Icons.folder className='size-4 text-primary/80 shrink-0' />
      );
    }
    return <Icons.user className='size-3.5 text-emerald-500 shrink-0' />;
  };

  return (
    <div
      onClick={() => onSelectNode(node.id, node.label)}
      style={{ paddingLeft: `${Math.max(level * 18, 8)}px` }}
      className={cn(
        'group flex items-center justify-between py-2 px-3 rounded-xl cursor-pointer transition-all duration-150 select-none border text-xs sm:text-sm',
        isSelected
          ? 'bg-primary/10 border-primary/40 shadow-xs text-foreground font-semibold'
          : 'bg-background/40 hover:bg-muted/40 border-transparent text-muted-foreground hover:text-foreground'
      )}
    >
      {/* Left side: Chevron, Icon, Role Badge, Label & Email */}
      <div className='flex items-center gap-2 min-w-0 flex-1 pr-2'>
        {hasChildren ? (
          <button
            type='button'
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(node.id);
            }}
            className='p-1 rounded-md hover:bg-muted/60 text-muted-foreground hover:text-foreground transition-colors'
          >
            {isExpanded ? (
              <Icons.chevronDown className='size-3.5 shrink-0' />
            ) : (
              <Icons.chevronRight className='size-3.5 shrink-0' />
            )}
          </button>
        ) : (
          <span className='size-5 shrink-0' />
        )}

        {getTierIcon(node.tier, isExpanded)}

        <span
          className={cn(
            'px-1.5 py-0.5 rounded-md font-bold text-[10px] tracking-wider uppercase border shrink-0',
            getTierBadgeStyle(node.tier)
          )}
        >
          {node.tier}
        </span>

        <div className='flex flex-col sm:flex-row sm:items-center sm:gap-2 min-w-0 truncate'>
          <span className='font-bold text-foreground truncate'>{node.label}</span>
          <span className='text-[11px] text-muted-foreground truncate opacity-80'>
            {node.email}
          </span>
        </div>
      </div>

      {/* Right side: Stats chips */}
      <div className='flex items-center gap-2 shrink-0'>
        {childCount > 0 && (
          <span className='hidden md:inline-flex items-center px-2 py-0.5 rounded-lg bg-muted/40 text-muted-foreground text-[11px] font-medium border border-border/40'>
            {childCount} traders
          </span>
        )}
        <span className='font-mono font-bold text-foreground text-xs'>
          ${node.volume.toLocaleString()}
        </span>
        <span className='px-1.5 py-0.5 rounded-md bg-primary/10 text-primary font-bold text-[10px] border border-primary/20'>
          {node.rebateRate}%
        </span>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create `src/features/exchange-manager/components/affiliate-tree-directory.tsx`**

```tsx
'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { brokerService, type TreeNode } from '@/lib/services';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AffiliateTreeNode } from './affiliate-tree-node';

interface AffiliateTreeDirectoryProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedExchangeId: string;
  selectedNodeId?: string;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
}

export function AffiliateTreeDirectory({
  tier,
  selectedExchangeId,
  selectedNodeId,
  onSelectNode
}: AffiliateTreeDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const brokerSlug = selectedExchangeId || null;

  const { isLoading, data: treeData } = useQuery({
    queryKey: ['brokers', 'tree', brokerSlug],
    queryFn: () => brokerService.getTree(brokerSlug),
    enabled: !!brokerSlug
  });

  const nodes = useMemo(() => treeData?.nodes || [], [treeData]);

  // Track expanded parent IDs
  const allParentIds = useMemo(() => {
    return new Set(
      nodes
        .filter((n) => nodes.some((child) => child.parentId === n.id))
        .map((n) => n.id)
    );
  }, [nodes]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set(['F0', 'F1-1', 'F1-2']));

  const handleToggleExpand = useCallback((nodeId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const handleExpandAll = useCallback(() => {
    setExpandedIds(new Set(allParentIds));
  }, [allParentIds]);

  const handleCollapseAll = useCallback(() => {
    setExpandedIds(new Set());
  }, []);

  // Filter nodes by search query
  const filteredNodes = useMemo(() => {
    if (!searchQuery.trim()) return nodes;
    const query = searchQuery.toLowerCase().trim();
    return nodes.filter(
      (n) =>
        n.label.toLowerCase().includes(query) ||
        n.email.toLowerCase().includes(query) ||
        n.id.toLowerCase().includes(query)
    );
  }, [nodes, searchQuery]);

  // Root node based on tier
  const rootNode = useMemo(() => {
    if (tier === 'F1') {
      return nodes.find((n) => n.type === 'F1') || nodes[0];
    }
    return nodes.find((n) => !n.parentId || n.type === 'F0') || nodes[0];
  }, [nodes, tier]);

  // Build tree structure mapping
  const childrenMap = useMemo(() => {
    const map = new Map<string, TreeNode[]>();
    for (const node of nodes) {
      if (node.parentId) {
        const list = map.get(node.parentId) || [];
        list.push(node);
        map.set(node.parentId, list);
      }
    }
    return map;
  }, [nodes]);

  if (isLoading) {
    return (
      <div className='flex flex-col items-center justify-center h-full gap-3 text-muted-foreground p-8'>
        <Icons.spinner className='size-6 animate-spin text-primary' />
        <span className='text-xs font-semibold'>Đang tải danh sách thành viên...</span>
      </div>
    );
  }

  // Recursive render helper
  const renderTree = (node: TreeNode, level = 0): React.ReactNode => {
    const children = childrenMap.get(node.id) || [];
    const isExpanded = expandedIds.has(node.id) || !!searchQuery.trim();
    const isSelected = selectedNodeId === node.id;

    return (
      <div key={node.id} className='flex flex-col gap-1'>
        <AffiliateTreeNode
          node={node}
          level={level}
          isExpanded={isExpanded}
          isSelected={isSelected}
          hasChildren={children.length > 0}
          childCount={children.length}
          onToggleExpand={handleToggleExpand}
          onSelectNode={onSelectNode}
        />

        {isExpanded && children.length > 0 && (
          <div className='flex flex-col gap-1 border-l border-border/40 ml-4 pl-1'>
            {children.map((child) => renderTree(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className='flex flex-col h-full w-full bg-background/50 rounded-2xl p-3 gap-3 overflow-hidden'>
      {/* Search and Action Toolbar */}
      <div className='flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pb-3 border-b border-border/40 shrink-0'>
        <div className='relative flex-1'>
          <Icons.search className='absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground' />
          <Input
            placeholder='Tìm kiếm đại lý, trader (tên, email)...'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className='pl-9 h-9 text-xs rounded-xl bg-background/60 border-border/60'
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className='absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
            >
              <Icons.close className='size-3.5' />
            </button>
          )}
        </div>

        <div className='flex items-center gap-1.5 shrink-0'>
          <Button
            variant='outline'
            size='sm'
            onClick={handleExpandAll}
            className='h-9 px-2.5 text-xs font-semibold rounded-xl gap-1.5'
          >
            <Icons.maximize className='size-3.5' />
            Mở rộng
          </Button>
          <Button
            variant='outline'
            size='sm'
            onClick={handleCollapseAll}
            className='h-9 px-2.5 text-xs font-semibold rounded-xl gap-1.5'
          >
            <Icons.minimize className='size-3.5' />
            Thu gọn
          </Button>
        </div>
      </div>

      {/* Tree Content Area */}
      <div className='flex-1 overflow-y-auto pr-1 flex flex-col gap-1'>
        {searchQuery.trim() ? (
          filteredNodes.length > 0 ? (
            filteredNodes.map((node) => (
              <AffiliateTreeNode
                key={node.id}
                node={node}
                level={0}
                isExpanded={false}
                isSelected={selectedNodeId === node.id}
                hasChildren={false}
                onToggleExpand={handleToggleExpand}
                onSelectNode={onSelectNode}
              />
            ))
          ) : (
            <div className='flex flex-col items-center justify-center py-12 text-muted-foreground text-xs'>
              <Icons.userX className='size-8 opacity-40 mb-2' />
              <span>Không tìm thấy thành viên phù hợp</span>
            </div>
          )
        ) : rootNode ? (
          renderTree(rootNode)
        ) : (
          <div className='flex flex-col items-center justify-center py-12 text-muted-foreground text-xs'>
            <span>Chưa có dữ liệu thành viên</span>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit component additions**
```bash
git add src/features/exchange-manager/components/affiliate-tree-node.tsx \
        src/features/exchange-manager/components/affiliate-tree-directory.tsx
git commit -m "feat(exchange-manager): create interactive affiliate tree directory and tree node components"
```

---

### Task 2: Integrate AffiliateTreeDirectory into TierParentView

**Files:**
- Modify: `src/features/exchange-manager/components/tier-parent-view.tsx`

**Interfaces:**
- Consumes: `<AffiliateTreeDirectory />`
- Produces: Updated `<TierParentView />` with tree directory inside Left Panel

- [ ] **Step 1: Update `src/features/exchange-manager/components/tier-parent-view.tsx`**
Replace `import { TreeDiagram } from './tree-diagram'` with `import { AffiliateTreeDirectory } from './affiliate-tree-directory'`.

```tsx
'use client';

import React from 'react';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Icons } from '@/components/icons';
import { AffiliateTreeDirectory } from './affiliate-tree-directory';
import { LeftMetrics } from './left-metrics';
import { TransactionTable } from './transaction-table';

interface TierParentViewProps {
  selectedExchangeId: string;
  selectedNodeId: string | undefined;
  selectedNodeLabel: string | undefined;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
  referralCode: string | null;
  tier: 'F0' | 'F1';
}

export function TierParentView({
  selectedExchangeId,
  selectedNodeId,
  selectedNodeLabel,
  onSelectNode,
  referralCode,
  tier
}: TierParentViewProps) {
  return (
    <div className='flex flex-col w-full h-[calc(100vh-140px)] min-h-[500px]'>
      {/* Resizable Docking Workspace */}
      <div className='flex-1 w-full min-h-0 relative overflow-hidden rounded-3xl border border-border/40 bg-card/10 backdrop-blur-sm'>
        <ResizablePanelGroup direction='horizontal' className='w-full h-full rounded-3xl'>
          {/* Left Panel: Affiliate Tree Directory */}
          <ResizablePanel
            defaultSize={45}
            minSize={30}
            maxSize={60}
            className='relative p-3 flex flex-col h-full'
          >
            <AffiliateTreeDirectory
              tier={tier}
              selectedExchangeId={selectedExchangeId}
              selectedNodeId={selectedNodeId}
              onSelectNode={onSelectNode}
            />
          </ResizablePanel>

          {/* Draggable Divider Handle */}
          <ResizableHandle
            withHandle
            className='bg-border/60 hover:bg-primary/50 transition-colors'
          />

          {/* Right Panel: Tabs (Realtime Transactions & Node Metrics) */}
          <ResizablePanel
            defaultSize={55}
            minSize={40}
            maxSize={70}
            className='p-3 flex flex-col h-full overflow-hidden bg-background/20'
          >
            <Tabs defaultValue='transactions' className='w-full h-full flex flex-col'>
              <div className='flex items-center justify-between gap-2 pb-2 shrink-0 border-b border-border/40'>
                <TabsList className='bg-muted/30 p-1 rounded-xl border border-border/40'>
                  <TabsTrigger
                    value='transactions'
                    className='text-xs font-bold gap-1.5 px-3 py-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg transition-all'
                  >
                    <Icons.history className='size-3.5' />
                    Giao Dịch Realtime
                  </TabsTrigger>
                  <TabsTrigger
                    value='metrics'
                    className='text-xs font-bold gap-1.5 px-3 py-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg transition-all'
                  >
                    <Icons.dashboard className='size-3.5' />
                    Chi Tiết & Hoa Hồng
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Tab 1: Live Transactions Table */}
              <TabsContent
                value='transactions'
                className='flex-1 min-h-0 mt-2 outline-none overflow-hidden'
              >
                <TransactionTable
                  selectedExchangeId={selectedExchangeId}
                  selectedNodeId={selectedNodeId}
                  selectedNodeLabel={selectedNodeLabel}
                />
              </TabsContent>

              {/* Tab 2: Node Metrics & Covenant Config */}
              <TabsContent
                value='metrics'
                className='flex-1 min-h-0 mt-2 outline-none overflow-hidden'
              >
                <LeftMetrics
                  activeNodeId={selectedNodeId || 'F0'}
                  activeNodeLabel={selectedNodeLabel}
                  selectedExchangeId={selectedExchangeId}
                  tier={tier}
                  referralCode={referralCode}
                />
              </TabsContent>
            </Tabs>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit integration**
```bash
git add src/features/exchange-manager/components/tier-parent-view.tsx
git commit -m "refactor(exchange-manager): integrate AffiliateTreeDirectory into TierParentView"
```

---

### Task 3: Remove ReactFlow and Obsolete Components

**Files:**
- Delete: `src/features/exchange-manager/components/tree-diagram.tsx`
- Delete: `src/features/exchange-manager/components/custom-tree-node.tsx`
- Modify: `package.json`

**Interfaces:**
- Consumes: None
- Produces: Removed `reactflow` dependency and cleaned components folder

- [ ] **Step 1: Delete obsolete component files**
```bash
git rm src/features/exchange-manager/components/tree-diagram.tsx \
       src/features/exchange-manager/components/custom-tree-node.tsx
```

- [ ] **Step 2: Remove `reactflow` dependency**
```bash
bun remove reactflow
```

- [ ] **Step 3: Commit removal**
```bash
git add package.json bun.lock
git commit -m "chore: remove reactflow dependency and legacy diagram components"
```

---

### Task 4: Documentation Alignment & Full Verification

**Files:**
- Modify: `docs/spec.md`

**Interfaces:**
- Consumes: Current clean tree directory architecture
- Produces: Validated codebase and updated specification

- [ ] **Step 1: Update `docs/spec.md`**
Update Section 3.2 and Section 4 to document `AffiliateTreeDirectory` and remove `reactflow`.

- [ ] **Step 2: Run full unit test suite**
Run: `bun test`
Expected: PASS (16 tests across all files).

- [ ] **Step 3: Run multi-tenant production build**
Run: `APP_TENANT=binance bun run build`
Expected: Build succeeds with 0 errors.

- [ ] **Step 4: Commit documentation & verification**
```bash
git add docs/spec.md
git commit -m "docs: update spec.md with affiliate tree directory architecture"
```
