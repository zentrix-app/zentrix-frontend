'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import type { TierCounts } from '../affiliate-tree';
import { Tier } from '../types';
import { TIER_SUMMARY_BADGE_CLASS } from './tier-styles';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface AffiliateTreeHeaderProps {
  title: string;
  countLabel: string | number;
  searchQuery: string;
  tierCounts: TierCounts;
  onSearchChange: (query: string) => void;
  onClearSearch: () => void;
}

const TIERS = Object.values(Tier);

export function AffiliateTreeHeader({
  title,
  countLabel,
  searchQuery,
  tierCounts,
  onSearchChange,
  onClearSearch
}: AffiliateTreeHeaderProps) {
  const t = useTranslations('exchange.affiliateTree');

  return (
    <div className='p-3 border-b border-border/50 bg-card/60 space-y-2.5'>
      <div className='flex items-center justify-between gap-2'>
        <div className='flex items-center gap-2 min-w-0'>
          <span className='text-xs font-bold tracking-tight text-foreground truncate'>{title}</span>
          <Badge
            variant='secondary'
            className='text-[10px] px-1.5 py-0 h-4.5 font-semibold bg-muted/60'
          >
            {countLabel}
          </Badge>
        </div>
      </div>

      <div className='relative flex items-center w-full'>
        <Icons.search className='absolute left-2.5 size-3.5 text-muted-foreground pointer-events-none' />
        <Input
          type='text'
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className='h-8 pl-8 pr-7 text-xs pointer-coarse:text-base bg-background/50 focus-visible:bg-background border-border/60 rounded-lg placeholder:text-muted-foreground/70'
        />
        {searchQuery && (
          <button
            type='button'
            onClick={onClearSearch}
            className={cn(
              TOUCH_TARGET,
              'absolute right-2 p-0.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer'
            )}
            aria-label={t('clearSearch')}
          >
            <Icons.close className='size-3.5' />
          </button>
        )}
      </div>

      <div className='flex items-center gap-1.5 flex-wrap pt-0.5'>
        {TIERS.filter((tier) => tierCounts[tier] > 0).map((tier) => (
          <Badge
            key={tier}
            variant='outline'
            className={cn('text-[10px] px-1.5 py-0 h-4', TIER_SUMMARY_BADGE_CLASS[tier])}
          >
            {tier}: {tierCounts[tier]}
          </Badge>
        ))}
      </div>
    </div>
  );
}
