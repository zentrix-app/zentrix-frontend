import { getTranslations } from 'next-intl/server';
import { ZCard, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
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
    { key: 'monthLots', value: formatAmount(stats.monthLots) },
    { key: 'branchReceived', value: formatAmount(stats.branchReceived) },
    { key: 'youKeep', value: formatAmount(stats.youKeep), highlight: true }
  ] as const;

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className='grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))]'>
        {items.map((item, i) => (
          <div
            key={item.key}
            className={cn('px-6 py-[18px]', i > 0 && 'border-z-line-soft border-l')}
          >
            <div className='flex items-center justify-between gap-2'>
              <div className={zText.eyebrow}>{t(item.key)}</div>
              {item.key === 'traders' && linkedThisMonth !== undefined && linkedThisMonth > 0 && (
                <ZPill tone='up' className='h-5 px-2 text-[11px]'>
                  {t('linkedThisMonth', { count: linkedThisMonth })}
                </ZPill>
              )}
            </div>
            <div className={cn(zText.mid, 'mt-0.5', 'highlight' in item && 'text-z-primary-text')}>
              <AutoCount text={item.value} />
            </div>
          </div>
        ))}
      </div>
    </ZCard>
  );
}
