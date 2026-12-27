import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { RateBase } from '@/features/network/types';
import { formatPercent } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { CHILD_TIER_BY_TIER } from '../constants';
import { formatLots } from '../format';
import type { Tier, TreeNode } from '../types';

interface AffiliateTreeNodeStatsProps {
  node: TreeNode;
  tier: Tier;
  hasChildren: boolean;
  childCount: number;
  badgeClass: string;
}

/** Child count, volume and rebate-rate chips on the right of a tree row. */
export function AffiliateTreeNodeStats({
  node,
  tier,
  hasChildren,
  childCount,
  badgeClass
}: AffiliateTreeNodeStatsProps) {
  const t = useTranslations('exchange.leftMetrics');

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

      {node.volume !== null && (
        <span className='inline-flex items-center text-[11px] font-medium text-muted-foreground bg-muted/40 px-2 py-0.5 rounded-md border border-border/40 whitespace-nowrap'>
          {formatLots(node.volume)} {t('volumeUnit')}
        </span>
      )}

      {node.rebateRate !== undefined && node.rebateRate > 0 && (
        <span className='hidden md:inline-flex text-[10px] text-muted-foreground/80 bg-muted/30 px-1.5 py-0.5 rounded border border-border/30 whitespace-nowrap'>
          {t(node.rateBase === RateBase.TOTAL ? 'rateOfTotal' : 'rateOfBranch', {
            rate: formatPercent(node.rebateRate)
          })}
        </span>
      )}
    </div>
  );
}
