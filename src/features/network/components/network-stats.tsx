import { getTranslations } from 'next-intl/server';
import { AutoCount } from '@/components/zentrix/motion';
import { ZCard, zStatStrip, zText } from '@/components/zentrix/primitives';
import { formatSignedPercent } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { NETWORK_PERIOD_CELL, NETWORK_PERIOD_GRID, NETWORK_PERIOD_HEADER } from '../constants';
import { formatActive, formatMetric } from '../format';
import type { NetworkPeriod } from '../types';

interface NetworkStatsProps {
  // Loads apart from the tree, so a slow report does not hold the page back
  period: Promise<NetworkPeriod>;
  unlinked: number;
}

interface StatItem {
  key: 'kept' | 'lots' | 'activeTraders' | 'clawback' | 'unlinked';
  value: string;
  changePercent?: number | null;
  tone?: string;
}

/** What the F0 acts on: money and volume against the last period, idle traders and recalls. */
export async function NetworkStats({ period, unlinked }: NetworkStatsProps) {
  const [t, data] = await Promise.all([getTranslations('network.stats'), period]);
  const items: StatItem[] = [
    { key: 'kept', value: formatMetric(data.kept), changePercent: data.keptChangePercent },
    { key: 'lots', value: formatMetric(data.lots), changePercent: data.lotsChangePercent },
    { key: 'activeTraders', value: formatActive(data.activeTraders, data.traders) },
    {
      key: 'clawback',
      value: formatMetric(data.clawback),
      tone: data.clawback ? 'text-z-down' : undefined
    },
    { key: 'unlinked', value: String(unlinked), tone: unlinked > 0 ? 'text-z-warn' : undefined }
  ];
  const hasChange = items.some((item) => typeof item.changePercent === 'number');

  return (
    <ZCard aria-label={t('ariaLabel')}>
      <div className={NETWORK_PERIOD_HEADER}>
        <span className='font-semibold'>{t('period')}</span>
        {hasChange && <span className='text-z-muted'>{t('compared')}</span>}
      </div>
      <div className={cn(zStatStrip.grid, NETWORK_PERIOD_GRID)}>
        {items.map(({ key, value, changePercent, tone }) => (
          <div key={key} className={cn(NETWORK_PERIOD_CELL, zStatStrip.cell)}>
            <div className={zText.eyebrow}>{t(key)}</div>
            <div className='mt-0.5 flex flex-wrap items-baseline gap-x-2'>
              <span className={cn(zText.mid, zStatStrip.value, tone)}>
                <AutoCount text={value} />
              </span>
              {typeof changePercent === 'number' && (
                <span
                  className={cn(
                    'num text-[12px] font-semibold',
                    changePercent < 0 ? 'text-z-down' : 'text-z-up'
                  )}
                >
                  {formatSignedPercent(changePercent)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </ZCard>
  );
}
