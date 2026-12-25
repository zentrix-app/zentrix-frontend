'use client';

import React, { memo } from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getNodeTier } from '../affiliate-tree';
import type { TreeNode } from '../types';
import { AffiliateTreeNodeStats } from './affiliate-tree-node-stats';
import { HighlightText } from './highlight-text';
import { TIER_STYLES } from './tier-styles';
import { TOUCH_TARGET } from '@/lib/touch-target';

export interface AffiliateTreeNodeProps {
  node: TreeNode;
  level?: number;
  isExpanded?: boolean;
  isSelected?: boolean;
  hasChildren?: boolean;
  childCount?: number;
  totalDescendantCount?: number;
  searchQuery?: string;
  onToggleExpand?: (nodeId: string, e?: { stopPropagation: () => void }) => void;
  onSelect?: (node: TreeNode) => void;
  className?: string;
}

const INDENT_PX = 20;
const BASE_PADDING_PX = 8;
const GUIDE_LINE_OFFSET_PX = 4;

const VOLUME_FORMAT = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
});

export const AffiliateTreeNode = memo(function AffiliateTreeNode({
  node,
  level = 0,
  isExpanded = false,
  isSelected = false,
  hasChildren = false,
  childCount = 0,
  searchQuery,
  onToggleExpand,
  onSelect,
  className
}: AffiliateTreeNodeProps) {
  const t = useTranslations('exchange.affiliateTree');
  const tier = getNodeTier(node);
  const config = TIER_STYLES[tier];
  const formattedVolume = VOLUME_FORMAT.format(node.volume ?? 0);

  const displayLabel = node.label || node.email || node.id;
  const hasDistinctEmail = !!node.email && node.email !== displayLabel;

  return (
    <div
      role='treeitem'
      aria-selected={isSelected}
      aria-expanded={hasChildren ? isExpanded : undefined}
      tabIndex={0}
      onClick={() => onSelect?.(node)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(node);
        } else if (hasChildren && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          onToggleExpand?.(node.id, e);
        }
      }}
      className={cn(
        'group relative flex pointer-coarse:min-h-11 items-center gap-2 py-2 px-2.5 rounded-xl transition-all duration-200 cursor-pointer select-none text-xs border my-0.5',
        isSelected
          ? 'bg-primary/15 border-primary/50 text-foreground shadow-sm ring-1 ring-primary/40 font-medium z-10'
          : cn(
              'border-transparent hover:bg-muted/60 text-muted-foreground hover:text-foreground',
              config.bgHoverClass
            ),
        config.accentGlow,
        className
      )}
      style={{
        paddingLeft: `${Math.max(0, level) * INDENT_PX + BASE_PADDING_PX}px`
      }}
    >
      {/* Indentation guide line for deep levels */}
      {level > 0 && (
        <span
          aria-hidden='true'
          className='absolute left-0 top-1/2 -translate-y-1/2 h-full border-l border-border/40 pointer-events-none'
          style={{ left: `${level * INDENT_PX - GUIDE_LINE_OFFSET_PX}px` }}
        />
      )}

      {/* Expand / Collapse Chevron Button */}
      <div className='shrink-0 flex items-center justify-center size-5'>
        {hasChildren ? (
          <button
            type='button'
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand?.(node.id, e);
            }}
            className={cn(
              TOUCH_TARGET,
              'flex items-center justify-center size-5 rounded-md hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-transform duration-200 cursor-pointer',
              isExpanded && 'text-foreground'
            )}
            aria-label={isExpanded ? t('collapseBranch') : t('expandBranch')}
          >
            {isExpanded ? (
              <Icons.chevronDown className='size-3.5' />
            ) : (
              <Icons.chevronRight className='size-3.5' />
            )}
          </button>
        ) : (
          <span className='flex items-center justify-center size-5'>
            <span
              className={cn(
                'size-1.5 rounded-full opacity-50 group-hover:opacity-100 transition-opacity',
                config.dotClass
              )}
            />
          </span>
        )}
      </div>

      {/* Node Icon (Folder for branches, User for leaves) */}
      <div className={cn('shrink-0 flex items-center justify-center size-5', config.textClass)}>
        {hasChildren ? (
          isExpanded ? (
            <Icons.folderOpen className='size-4' />
          ) : (
            <Icons.folder className='size-4' />
          )
        ) : (
          <Icons.user className='size-4' />
        )}
      </div>

      {/* Node Label, Email & Tier Badge */}
      <div className='flex flex-col min-w-0 flex-1 gap-0.5'>
        <div className='flex items-center gap-1.5 flex-wrap min-w-0'>
          <span
            className={cn(
              'text-xs font-semibold truncate',
              isSelected ? 'text-primary font-bold' : 'text-foreground'
            )}
          >
            <HighlightText text={displayLabel} query={searchQuery} />
          </span>
          <Badge
            variant='outline'
            className={cn(
              'text-[10px] px-1.5 py-0 font-medium h-4.5 border shrink-0',
              config.badgeClass
            )}
          >
            {tier}
          </Badge>
        </div>

        {hasDistinctEmail && (
          <span className='text-[10px] text-muted-foreground truncate'>
            <HighlightText text={node.email || ''} query={searchQuery} />
          </span>
        )}
      </div>

      <AffiliateTreeNodeStats
        node={node}
        tier={tier}
        hasChildren={hasChildren}
        childCount={childCount}
        badgeClass={config.badgeClass}
        formattedVolume={formattedVolume}
      />
    </div>
  );
});

export default AffiliateTreeNode;
