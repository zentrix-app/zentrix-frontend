'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Icons } from '@/components/icons';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { brokerService, type TreeNode, type TreeEdge } from '@/lib/services';
import { AffiliateTreeNode } from './affiliate-tree-node';

export interface HierarchyNode extends TreeNode {
  children: HierarchyNode[];
  totalDescendants: number;
}

export interface AffiliateTreeDirectoryProps {
  tier?: 'F0' | 'F1' | 'F2';
  selectedExchangeId?: string;
  nodes?: TreeNode[];
  edges?: TreeEdge[] | Array<{ id?: string; source: string; target: string }>;
  selectedNodeId?: string;
  onSelectNode?: (id: string | undefined, label: string | undefined) => void;
  className?: string;
  isLoading?: boolean;
  title?: string;
  defaultExpanded?: boolean;
}

export function AffiliateTreeDirectory({
  tier: _tier,
  selectedExchangeId,
  nodes: nodesProp,
  edges: edgesProp,
  selectedNodeId,
  onSelectNode,
  className,
  isLoading: isLoadingProp = false,
  title = 'Cây Phân Cấp Đại Lý',
  defaultExpanded = true
}: AffiliateTreeDirectoryProps) {
  const brokerSlug = selectedExchangeId || null;
  const { isLoading: isQueryLoading, data: treeData } = useQuery({
    queryKey: ['brokers', 'tree', brokerSlug],
    queryFn: () => brokerService.getTree(brokerSlug),
    enabled: !!brokerSlug && (!nodesProp || nodesProp.length === 0)
  });

  const nodes = useMemo(() => nodesProp ?? treeData?.nodes ?? [], [nodesProp, treeData]);
  const edges = useMemo(() => edgesProp ?? treeData?.edges ?? [], [edgesProp, treeData]);
  const isLoading =
    isLoadingProp || (!!brokerSlug && isQueryLoading && (!nodesProp || nodesProp.length === 0));

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    if (!defaultExpanded || !nodes.length) return new Set<string>();
    // Default expand all non-leaf nodes
    return new Set(
      nodes.filter((n) => !n.parentId || n.type === 'F0' || n.type === 'F1').map((n) => n.id)
    );
  });

  // Auto-expand default nodes once async nodes data arrives
  useEffect(() => {
    if (defaultExpanded && nodes.length > 0 && expandedIds.size === 0) {
      setExpandedIds(
        new Set(
          nodes.filter((n) => !n.parentId || n.type === 'F0' || n.type === 'F1').map((n) => n.id)
        )
      );
    }
  }, [nodes, defaultExpanded, expandedIds.size]);
  // 1. Build parentId map if missing using edges
  const normalizedNodes = useMemo(() => {
    if (!nodes || nodes.length === 0) return [];
    const edgeTargetToSourceMap = new Map<string, string>();
    edges.forEach((edge) => {
      if (edge.source && edge.target) {
        edgeTargetToSourceMap.set(edge.target, edge.source);
      }
    });

    return nodes.map((node) => {
      const parentId = node.parentId ?? edgeTargetToSourceMap.get(node.id);
      return {
        ...node,
        parentId
      };
    });
  }, [nodes, edges]);

  // 2. Build full hierarchical tree
  const { rootNodes, allParentIds, totalCount, tierCounts } = useMemo(() => {
    const nodeMap = new Map<string, HierarchyNode>();
    const parents = new Set<string>();
    const counts = { F0: 0, F1: 0, F2: 0 };

    normalizedNodes.forEach((node) => {
      const tierKey = (node.tier || node.type || node.tierLabel || 'F1') as 'F0' | 'F1' | 'F2';
      if (counts[tierKey] !== undefined) {
        counts[tierKey]++;
      }
      nodeMap.set(node.id, {
        ...node,
        children: [],
        totalDescendants: 0
      });
    });

    const roots: HierarchyNode[] = [];

    normalizedNodes.forEach((node) => {
      const hierarchyNode = nodeMap.get(node.id)!;
      if (node.parentId && nodeMap.has(node.parentId)) {
        const parentNode = nodeMap.get(node.parentId)!;
        parentNode.children.push(hierarchyNode);
        parents.add(parentNode.id);
      } else {
        roots.push(hierarchyNode);
      }
    });

    // Helper to calculate total descendants recursively
    function calculateDescendants(node: HierarchyNode): number {
      let count = 0;
      for (const child of node.children) {
        count += 1 + calculateDescendants(child);
      }
      node.totalDescendants = count;
      return count;
    }

    roots.forEach(calculateDescendants);

    return {
      rootNodes: roots,
      allParentIds: parents,
      totalCount: normalizedNodes.length,
      tierCounts: counts
    };
  }, [normalizedNodes]);

  // 3. Search and filtering logic
  const { filteredRoots, matchedNodeIds, isFiltering } = useMemo(() => {
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      return {
        filteredRoots: rootNodes,
        matchedNodeIds: new Set<string>(),
        isFiltering: false
      };
    }

    const matchedIds = new Set<string>();
    const ancestorIds = new Set<string>();

    // Helper to check if a single node matches query
    function nodeMatches(node: TreeNode): boolean {
      const labelMatch = (node.label || '').toLowerCase().includes(trimmed);
      const emailMatch = (node.email || '').toLowerCase().includes(trimmed);
      const idMatch = (node.id || '').toLowerCase().includes(trimmed);
      const walletMatch = (node.walletAddress || '').toLowerCase().includes(trimmed);
      const tierMatch = (node.tier || node.type || node.tierLabel || '')
        .toLowerCase()
        .includes(trimmed);
      return labelMatch || emailMatch || idMatch || walletMatch || tierMatch;
    }

    // Traverse and prune tree to only matching nodes & their ancestor chains
    function filterNode(node: HierarchyNode, ancestors: string[]): HierarchyNode | null {
      const isSelfMatch = nodeMatches(node);
      if (isSelfMatch) {
        matchedIds.add(node.id);
        ancestors.forEach((id) => ancestorIds.add(id));
      }

      const currentPath = [...ancestors, node.id];
      const matchingChildren: HierarchyNode[] = [];

      for (const child of node.children) {
        const filteredChild = filterNode(child, currentPath);
        if (filteredChild) {
          matchingChildren.push(filteredChild);
        }
      }

      if (isSelfMatch || matchingChildren.length > 0) {
        return {
          ...node,
          children: matchingChildren
        };
      }

      return null;
    }

    const filtered: HierarchyNode[] = [];
    for (const root of rootNodes) {
      const filteredRoot = filterNode(root, []);
      if (filteredRoot) {
        filtered.push(filteredRoot);
      }
    }

    return {
      filteredRoots: filtered,
      matchedNodeIds: new Set([...matchedIds, ...ancestorIds]),
      isFiltering: true
    };
  }, [rootNodes, searchQuery]);

  // Handle auto-expansion during search
  React.useEffect(() => {
    if (isFiltering && matchedNodeIds.size > 0) {
      setExpandedIds((prev) => {
        const next = new Set(prev);
        matchedNodeIds.forEach((id) => next.add(id));
        return next;
      });
    }
  }, [isFiltering, matchedNodeIds]);

  // Expand / Collapse Handlers
  const handleToggleExpand = useCallback((nodeId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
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

  const handleSelectNode = useCallback(
    (node: TreeNode) => {
      if (selectedNodeId === node.id) {
        // Deselect if already selected
        onSelectNode?.(undefined, undefined);
      } else {
        onSelectNode?.(node.id, node.label || node.email || node.id);
      }
    },
    [selectedNodeId, onSelectNode]
  );

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  // Recursive Tree Renderer
  const renderTree = useCallback(
    (node: HierarchyNode, level: number = 0): React.ReactNode => {
      const hasChildren = node.children && node.children.length > 0;
      const isExpanded = expandedIds.has(node.id);
      const isSelected = selectedNodeId === node.id;

      return (
        <React.Fragment key={node.id}>
          <AffiliateTreeNode
            node={node}
            level={level}
            isExpanded={isExpanded}
            isSelected={isSelected}
            hasChildren={hasChildren}
            childCount={node.children.length}
            totalDescendantCount={node.totalDescendants}
            searchQuery={searchQuery}
            onToggleExpand={handleToggleExpand}
            onSelect={handleSelectNode}
          />
          {hasChildren && isExpanded && (
            <div className='flex flex-col relative'>
              {node.children.map((child) => renderTree(child, level + 1))}
            </div>
          )}
        </React.Fragment>
      );
    },
    [expandedIds, selectedNodeId, searchQuery, handleToggleExpand, handleSelectNode]
  );

  return (
    <div
      className={cn(
        'flex flex-col h-full w-full rounded-2xl border border-border/50 bg-card/40 backdrop-blur-md overflow-hidden shadow-sm',
        className
      )}
    >
      {/* Header Bar */}
      <div className='p-3 border-b border-border/50 bg-card/60 space-y-2.5'>
        <div className='flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 min-w-0'>
            <span className='text-xs font-bold tracking-tight text-foreground truncate'>
              {title}
            </span>
            <Badge
              variant='secondary'
              className='text-[10px] px-1.5 py-0 h-4.5 font-semibold bg-muted/60'
            >
              {isFiltering ? `${filteredRoots.length}/${totalCount}` : totalCount}
            </Badge>
          </div>

          {/* Expand / Collapse All Quick Actions */}
          <div className='flex items-center gap-1 shrink-0'>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={handleExpandAll}
              className='h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80'
              title='Mở rộng tất cả'
              aria-label='Mở rộng tất cả'
            >
              <Icons.maximize className='size-3.5' />
            </Button>
            <Button
              type='button'
              variant='ghost'
              size='icon'
              onClick={handleCollapseAll}
              className='h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/80'
              title='Thu gọn tất cả'
              aria-label='Thu gọn tất cả'
            >
              <Icons.minimize className='size-3.5' />
            </Button>
          </div>
        </div>

        {/* Search Bar with Clear Button */}
        <div className='relative flex items-center w-full'>
          <Icons.search className='absolute left-2.5 size-3.5 text-muted-foreground pointer-events-none' />
          <Input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Tìm kiếm thành viên, email, tier...'
            className='h-8 pl-8 pr-7 text-xs bg-background/50 focus-visible:bg-background border-border/60 rounded-lg placeholder:text-muted-foreground/70'
          />
          {searchQuery && (
            <button
              type='button'
              onClick={handleClearSearch}
              className='absolute right-2 p-0.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer'
              aria-label='Xóa tìm kiếm'
            >
              <Icons.close className='size-3.5' />
            </button>
          )}
        </div>

        {/* Tier Distribution Badges */}
        <div className='flex items-center gap-1.5 flex-wrap pt-0.5'>
          {tierCounts.F0 > 0 && (
            <Badge
              variant='outline'
              className='text-[10px] px-1.5 py-0 h-4 bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
            >
              F0: {tierCounts.F0}
            </Badge>
          )}
          {tierCounts.F1 > 0 && (
            <Badge
              variant='outline'
              className='text-[10px] px-1.5 py-0 h-4 bg-primary/10 text-primary border-primary/30'
            >
              F1: {tierCounts.F1}
            </Badge>
          )}
          {tierCounts.F2 > 0 && (
            <Badge
              variant='outline'
              className='text-[10px] px-1.5 py-0 h-4 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
            >
              F2: {tierCounts.F2}
            </Badge>
          )}
        </div>
      </div>

      {/* Directory Content / Tree Body */}
      <ScrollArea className='flex-1 p-2'>
        {isLoading ? (
          <div className='flex flex-col items-center justify-center py-12 px-4 text-center space-y-2.5 text-muted-foreground'>
            <Icons.spinner className='size-6 animate-spin text-primary' />
            <p className='text-xs'>Đang tải cấu trúc cây đại lý...</p>
          </div>
        ) : normalizedNodes.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-12 px-4 text-center space-y-2 text-muted-foreground'>
            <Icons.userX className='size-8 stroke-1 text-muted-foreground/60' />
            <p className='text-xs font-medium'>Chưa có dữ liệu thành viên</p>
            <p className='text-[11px] text-muted-foreground/70'>
              Cây đại lý chưa có nút thành viên nào.
            </p>
          </div>
        ) : filteredRoots.length === 0 ? (
          <div className='flex flex-col items-center justify-center py-10 px-4 text-center space-y-2 text-muted-foreground'>
            <Icons.search className='size-7 stroke-1 text-muted-foreground/60' />
            <p className='text-xs font-medium'>Không tìm thấy thành viên</p>
            <p className='text-[11px] text-muted-foreground/70'>
              Không có kết quả nào khớp với từ khóa &ldquo;{searchQuery}&rdquo;.
            </p>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={handleClearSearch}
              className='mt-2 text-xs gap-1 h-7 px-2.5 rounded-lg'
            >
              <Icons.close className='size-3' />
              Xóa bộ lọc
            </Button>
          </div>
        ) : (
          <div role='tree' className='flex flex-col space-y-0.5'>
            {filteredRoots.map((root) => renderTree(root, 0))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

export default AffiliateTreeDirectory;
