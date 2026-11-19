import { getTranslations } from 'next-intl/server';
import { ZCard, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { NetworkStats as NetworkStatsData } from '../api/types';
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
    { key: 'monthLots', value: formatAmount(stats.monthLots) }
  ] as const;

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className='grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))]'>
        {items.map((item, i) => (
          <div
            key={item.key}
            className={cn('px-6 py-[18px]', i > 0 && 'border-z-line-soft border-l')}
          >
            <div className={zText.eyebrow}>{t(item.key)}</div>
            <div className={cn(zText.mid, 'mt-0.5', 'warn' in item && 'text-z-warn')}>
              <AutoCount text={item.value} />
            </div>
          </div>
        ))}
      </div>
    </ZCard>
  );
}
