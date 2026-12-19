import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { CHILD_TIER_BY_TIER } from '../constants';
import type { Tier, TreeNode } from '../types';

interface AffiliateTreeNodeStatsProps {
  node: TreeNode;
  tier: Tier;
  hasChildren: boolean;
  childCount: number;
  badgeClass: string;
  formattedVolume: string;
}

/** Child count, volume and rebate-rate chips on the right of a tree row. */
export function AffiliateTreeNodeStats({
  node,
  tier,
  hasChildren,
  childCount,
  badgeClass,
  formattedVolume
}: AffiliateTreeNodeStatsProps) {
  return (
    <div className='flex items-center gap-1.5 shrink-0 ml-auto text-xs'>
      {hasChildren && childCount > 0 && (
        <Badge
          variant='secondary'
          className={cn(
            'text-[10px] px-1.5 py-0 h-5 font-semibold border hidden sm:inline-flex',
            badgeClass
          )}
        >
          {childCount} {CHILD_TIER_BY_TIER.get(tier)}
        </Badge>
      )}

      {node.volume !== undefined && node.volume !== null && (
        <span className='inline-flex items-center text-[11px] font-medium text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md border border-border/40 whitespace-nowrap'>
          {formattedVolume}
        </span>
      )}

      {node.rebateRate !== undefined && node.rebateRate > 0 && (
        <span className='hidden md:inline-flex text-[10px] text-muted-foreground/80 bg-muted/30 px-1.5 py-0.5 rounded border border-border/30'>
          {node.rebateRate}%
        </span>
      )}
    </div>
  );
}
