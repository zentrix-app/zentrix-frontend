import { getTranslations } from 'next-intl/server';
import { ZCard, zStatStrip, zText } from '@/components/zentrix/primitives';
import { AutoCount } from '@/components/zentrix/motion';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { BRANCH_STATS_CELL, BRANCH_STATS_FOOTER, BRANCH_STATS_GRID } from '../constants';
import { formatMetric } from '../format';
import type { BranchStats as BranchStatsData } from '../types';

interface BranchStatsProps {
  stats: BranchStatsData;
}

interface StatItem {
  key: 'youKeep' | 'branchReceived' | 'traders';
  value: string;
  hint?: string;
  tone?: string;
}

export async function BranchStats({ stats }: BranchStatsProps) {
  const t = await getTranslations('network.branch.stats');
  const { activeTraders, own, former } = stats;
  const items: StatItem[] = [
    { key: 'youKeep', value: formatMetric(stats.youKeep), tone: 'text-z-primary-text' },
    { key: 'branchReceived', value: formatMetric(stats.branchReceived) },
    {
      key: 'traders',
      value: String(stats.traders),
      hint: activeTraders > 0 ? t('activeTraders', { count: activeTraders }) : undefined
    }
  ];

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className={cn(zStatStrip.grid, BRANCH_STATS_GRID)}>
        {items.map(({ key, value, hint, tone }) => (
          <div key={key} className={cn(BRANCH_STATS_CELL, zStatStrip.cell)}>
            <div className={zText.eyebrow}>{t(key)}</div>
            <div className='mt-0.5 flex flex-wrap items-baseline gap-x-2'>
              <span className={cn(zText.mid, zStatStrip.value, tone)}>
                <AutoCount text={value} />
              </span>
              {hint && <span className='text-z-muted text-[12px]'>{hint}</span>}
            </div>
          </div>
        ))}
      </div>
      <p className={cn(BRANCH_STATS_FOOTER, 'text-z-muted m-0 text-[11px]')}>
        {own !== 0 && `${t('own', { amount: formatAmount(own) })} `}
        {former !== 0 && `${t('former', { amount: formatAmount(former) })} `}
        {t('allTime')}
      </p>
    </ZCard>
  );
}
