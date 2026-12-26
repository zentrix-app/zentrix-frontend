import { getTranslations } from 'next-intl/server';
import { ZCard, ZPill, zStatStrip, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { NETWORK_STATS_GRID } from '../constants';
import { formatMetric } from '../format';
import type { BranchStats as BranchStatsData } from '../types';
import { AutoCount } from '@/components/zentrix/motion';

interface BranchStatsProps {
  stats: BranchStatsData;
  linkedThisMonth?: number;
}

export async function BranchStats({ stats, linkedThisMonth }: BranchStatsProps) {
  const t = await getTranslations('network.branch.stats');
  const items = [
    { key: 'traders', value: String(stats.traders) },
    { key: 'activeTraders', value: String(stats.activeTraders) },
    { key: 'totalLots', value: formatMetric(stats.totalLots) },
    { key: 'branchReceived', value: formatMetric(stats.branchReceived) },
    { key: 'youKeep', value: formatMetric(stats.youKeep), highlight: true }
  ] as const;

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className={cn(zStatStrip.grid, NETWORK_STATS_GRID)}>
        {items.map((item) => (
          <div key={item.key} className={cn('py-[18px]', zStatStrip.cell)}>
            <div className='flex items-center justify-between gap-2 max-[700px]:flex-wrap max-[700px]:gap-y-0.5'>
              <div className={zText.eyebrow}>{t(item.key)}</div>
              {item.key === 'traders' && linkedThisMonth !== undefined && linkedThisMonth > 0 && (
                <ZPill tone='up' className='h-5 px-2 text-[11px]'>
                  {t('linkedThisMonth', { count: linkedThisMonth })}
                </ZPill>
              )}
            </div>
            <div
              className={cn(
                zText.mid,
                zStatStrip.value,
                'mt-0.5',
                'highlight' in item && 'text-z-primary-text'
              )}
            >
              <AutoCount text={item.value} />
            </div>
          </div>
        ))}
      </div>
    </ZCard>
  );
}
