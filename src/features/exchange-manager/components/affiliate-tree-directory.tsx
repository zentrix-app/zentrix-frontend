'use client';

import { useTranslations } from 'next-intl';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import type { HierarchyNode } from '../affiliate-tree';
import { useAffiliateTree } from '../use-affiliate-tree';
import type { Tier, TreeEdge, TreeNode } from '../types';
import { AffiliateTreeBody } from './affiliate-tree-body';
import { AffiliateTreeHeader } from './affiliate-tree-header';

export type { HierarchyNode };

export interface AffiliateTreeDirectoryProps {
  tier?: Tier;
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
  selectedExchangeId,
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  className,
  isLoading,
  title,
  defaultExpanded
}: AffiliateTreeDirectoryProps) {
  const t = useTranslations('exchange.affiliateTree');
  const tree = useAffiliateTree({
    selectedExchangeId,
    nodes,
    edges,
    selectedNodeId,
    onSelectNode,
    isLoading,
    defaultExpanded
  });

  return (
    <div
      className={cn(
        'flex flex-col h-full w-full rounded-2xl border border-border/50 bg-card/40 backdrop-blur-md overflow-hidden shadow-sm',
        className
      )}
    >
      <AffiliateTreeHeader
        title={title ?? t('title')}
        countLabel={
          tree.isFiltering ? `${tree.filteredRoots.length}/${tree.totalCount}` : tree.totalCount
        }
        searchQuery={tree.searchQuery}
        tierCounts={tree.tierCounts}
        onSearchChange={tree.setSearchQuery}
        onClearSearch={tree.clearSearch}
      />

      <ScrollArea className='flex-1 p-2'>
        <AffiliateTreeBody
          isLoading={tree.isLoading}
          isEmpty={tree.isEmpty}
          roots={tree.filteredRoots}
          searchQuery={tree.searchQuery}
          selectedNodeId={selectedNodeId}
          expandedIds={tree.expandedIds}
          onToggleExpand={tree.toggleExpand}
          onSelect={tree.selectNode}
          onClearSearch={tree.clearSearch}
        />
      </ScrollArea>
    </div>
  );
}

export default AffiliateTreeDirectory;
