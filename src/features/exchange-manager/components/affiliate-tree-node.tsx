'use client';

import React, { memo } from 'react';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { TreeNode, Tier } from '@/lib/services/broker.service';

export interface AffiliateTreeNodeProps {
  node: TreeNode;
  level?: number;
  isExpanded?: boolean;
  isSelected?: boolean;
  hasChildren?: boolean;
  childCount?: number;
  totalDescendantCount?: number;
  searchQuery?: string;
  onToggleExpand?: (nodeId: string, e: React.MouseEvent) => void;
  onSelect?: (node: TreeNode) => void;
  className?: string;
}

const tierConfig: Record<
  Tier,
  {
    badgeLabel: string;
    badgeClass: string;
    borderClass: string;
    bgHoverClass: string;
    textClass: string;
    dotClass: string;
    accentGlow: string;
  }
> = {
  F0: {
    badgeLabel: 'F0 - Tổng Đại Lý',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    borderClass: 'border-amber-500/30 hover:border-amber-500/60',
    bgHoverClass: 'hover:bg-amber-500/5',
    textClass: 'text-amber-500 dark:text-amber-400',
    dotClass: 'bg-amber-500',
    accentGlow: 'shadow-amber-500/10'
  },
  F1: {
    badgeLabel: 'F1 - Đại Lý',
    badgeClass: 'bg-primary/15 text-primary border-primary/30',
    borderClass: 'border-primary/30 hover:border-primary/60',
    bgHoverClass: 'hover:bg-primary/5',
    textClass: 'text-primary',
    dotClass: 'bg-primary',
    accentGlow: 'shadow-primary/10'
  },
  F2: {
    badgeLabel: 'F2 - Trader',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    borderClass: 'border-emerald-500/30 hover:border-emerald-500/60',
    bgHoverClass: 'hover:bg-emerald-500/5',
    textClass: 'text-emerald-500 dark:text-emerald-400',
    dotClass: 'bg-emerald-500',
    accentGlow: 'shadow-emerald-500/10'
  }
};

function HighlightText({ text, query }: { text: string; query?: string }) {
  if (!query || !query.trim()) return <>{text}</>;
  const trimmed = query.trim();
  const lowerText = text.toLowerCase();
  const lowerQuery = trimmed.toLowerCase();
  const matchIndex = lowerText.indexOf(lowerQuery);

  if (matchIndex === -1) return <>{text}</>;

  const before = text.slice(0, matchIndex);
  const match = text.slice(matchIndex, matchIndex + trimmed.length);
  const after = text.slice(matchIndex + trimmed.length);

  return (
    <>
      {before}
      <mark className='bg-amber-400/30 text-foreground rounded-xs px-0.5 font-semibold'>
        {match}
      </mark>
      {after}
    </>
  );
}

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
  const tier = (node.tier || node.type || node.tierLabel || 'F1') as Tier;
  const config = tierConfig[tier] || tierConfig.F1;

  const formattedVolume = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(node.volume ?? 0);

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
          onToggleExpand?.(node.id, e as unknown as React.MouseEvent);
        }
      }}
      className={cn(
        'group relative flex items-center gap-2 py-2 px-2.5 rounded-xl transition-all duration-200 cursor-pointer select-none text-xs border my-0.5',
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
        paddingLeft: `${Math.max(0, level) * 20 + 8}px`
      }}
    >
      {/* Indentation guide line for deep levels */}
      {level > 0 && (
        <span
          aria-hidden='true'
          className='absolute left-0 top-1/2 -translate-y-1/2 h-full border-l border-border/40 pointer-events-none'
          style={{ left: `${level * 20 - 4}px` }}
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
              'flex items-center justify-center size-5 rounded-md hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-transform duration-200 cursor-pointer',
              isExpanded && 'text-foreground'
            )}
            aria-label={isExpanded ? 'Thu gọn nhánh' : 'Mở rộng nhánh'}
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
            <HighlightText text={node.email} query={searchQuery} />
          </span>
        )}
      </div>

      {/* Stats Chips (Volume & Child Count) */}
      <div className='flex items-center gap-1.5 shrink-0 ml-auto text-xs'>
        {/* Child count chip */}
        {hasChildren && childCount > 0 && (
          <Badge
            variant='secondary'
            className={cn(
              'text-[10px] px-1.5 py-0 h-5 font-semibold border hidden sm:inline-flex',
              config.badgeClass
            )}
          >
            {childCount} {tier === 'F0' ? 'F1' : 'F2'}
          </Badge>
        )}

        {/* Volume Chip */}
        {node.volume !== undefined && node.volume !== null && (
          <span className='inline-flex items-center text-[11px] font-medium text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md border border-border/40 whitespace-nowrap'>
            {formattedVolume}
          </span>
        )}

        {/* Rebate rate chip if available */}
        {node.rebateRate !== undefined && node.rebateRate > 0 && (
          <span className='hidden md:inline-flex text-[10px] text-muted-foreground/80 bg-muted/30 px-1.5 py-0.5 rounded border border-border/30'>
            {node.rebateRate}%
          </span>
        )}
      </div>
    </div>
  );
});

export default AffiliateTreeNode;
