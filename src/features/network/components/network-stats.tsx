import { getTranslations } from 'next-intl/server';
import { ZCard, zStatStrip, zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { NETWORK_STATS_GRID } from '../constants';
import { formatMetric } from '../format';
import type { NetworkStats as NetworkStatsData } from '../types';
import { AutoCount } from '@/components/zentrix/motion';

interface NetworkStatsProps {
  stats: NetworkStatsData;
}

export async function NetworkStats({ stats }: NetworkStatsProps) {
  const t = await getTranslations('network.stats');
  const items = [
    { key: 'members', value: String(stats.members) },
    { key: 'f1Agents', value: String(stats.f1Agents) },
    { key: 'f2Traders', value: String(stats.f2Traders) },
    { key: 'unlinked', value: String(stats.unlinked), warn: true },
    { key: 'totalLots', value: formatMetric(stats.totalLots) }
  ] as const;

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className={cn(zStatStrip.grid, NETWORK_STATS_GRID)}>
        {items.map((item) => (
          <div key={item.key} className={cn('py-[18px]', zStatStrip.cell)}>
            <div className={zText.eyebrow}>{t(item.key)}</div>
            <div
              className={cn(zText.mid, zStatStrip.value, 'mt-0.5', 'warn' in item && 'text-z-warn')}
            >
              <AutoCount text={item.value} />
            </div>
          </div>
        ))}
      </div>
    </ZCard>
  );
}
