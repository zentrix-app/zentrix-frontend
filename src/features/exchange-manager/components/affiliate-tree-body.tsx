'use client';

import { Fragment, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import type { HierarchyNode } from '../affiliate-tree';
import type { TreeNode } from '../types';
import { AffiliateTreeNode } from './affiliate-tree-node';

interface AffiliateTreeBodyProps {
  isLoading: boolean;
  isEmpty: boolean;
  roots: HierarchyNode[];
  searchQuery: string;
  selectedNodeId?: string;
  expandedIds: Set<string>;
  onToggleExpand: (nodeId: string, event?: { stopPropagation: () => void }) => void;
  onSelect: (node: TreeNode) => void;
  onClearSearch: () => void;
}

export function AffiliateTreeBody({
  isLoading,
  isEmpty,
  roots,
  searchQuery,
  selectedNodeId,
  expandedIds,
  onToggleExpand,
  onSelect,
  onClearSearch
}: AffiliateTreeBodyProps) {
  const t = useTranslations('exchange.affiliateTree');

  const renderTree = (node: HierarchyNode, level: number): ReactNode => {
    const hasChildren = node.children.length > 0;
    const isExpanded = expandedIds.has(node.id);

    return (
      <Fragment key={node.id}>
        <AffiliateTreeNode
          node={node}
          level={level}
          isExpanded={isExpanded}
          isSelected={selectedNodeId === node.id}
          hasChildren={hasChildren}
          childCount={node.children.length}
          totalDescendantCount={node.totalDescendants}
          searchQuery={searchQuery}
          onToggleExpand={onToggleExpand}
          onSelect={onSelect}
        />
        {hasChildren && isExpanded && (
          <div className='flex flex-col relative'>
            {node.children.map((child) => renderTree(child, level + 1))}
          </div>
        )}
      </Fragment>
    );
  };

  if (isLoading) {
    return (
      <div className='flex flex-col items-center justify-center py-12 px-4 text-center space-y-2.5 text-muted-foreground'>
        <Icons.spinner className='size-6 animate-spin text-primary' />
        <p className='text-xs'>{t('loading')}</p>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <div className='flex flex-col items-center justify-center py-12 px-4 text-center space-y-2 text-muted-foreground'>
        <Icons.userX className='size-8 stroke-1 text-muted-foreground/60' />
        <p className='text-xs font-medium'>{t('empty')}</p>
        <p className='text-[11px] text-muted-foreground/70'>{t('emptyDesc')}</p>
      </div>
    );
  }

  if (roots.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center py-10 px-4 text-center space-y-2 text-muted-foreground'>
        <Icons.search className='size-7 stroke-1 text-muted-foreground/60' />
        <p className='text-xs font-medium'>{t('notFound')}</p>
        <p className='text-[11px] text-muted-foreground/70'>
          {t('notFoundDesc', { query: searchQuery })}
        </p>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={onClearSearch}
          className='mt-2 text-xs gap-1 h-7 px-2.5 rounded-lg'
        >
          <Icons.close className='size-3' />
          {t('resetSearch')}
        </Button>
      </div>
    );
  }

  return (
    <div role='tree' className='flex flex-col space-y-0.5'>
      {roots.map((root) => renderTree(root, 0))}
    </div>
  );
}
