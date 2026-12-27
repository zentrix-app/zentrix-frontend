import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZAvatar, ZCard, ZCardBody, zText } from '@/components/zentrix/primitives';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import { buildTraderTradesHref, formatMetric } from '../format';
import type { NetworkTrader } from '../types';
import { NetworkFlowSplit } from './flow-split';
import { StatTile } from './stat-tile';

interface TraderDetailCardProps {
  trader: NetworkTrader;
  // F1 the trader belongs to
  agentName: string;
  agentShortName: string;
}

// Detail of an F2 picked in the F0 tree
export function TraderDetailCard({ trader, agentName, agentShortName }: TraderDetailCardProps) {
  const t = useTranslations('network.traderDetail');

  return (
    <ZCard aria-label={t('ariaLabel', { name: trader.name })}>
      <ZCardBody className='gap-[18px] p-6 max-[700px]:p-4'>
        <div className='flex items-center gap-3.5'>
          <ZAvatar initials={trader.initials} tone={trader.tone} className='size-12 text-[15px]' />
          <div className='min-w-0 flex-1'>
            <div className='truncate text-[17px] font-bold'>{trader.name}</div>
            <div className='text-z-muted text-[11px]'>
              {t('meta', { agent: agentName, lots: formatMetric(trader.lots) })}
            </div>
            <div className='text-z-muted truncate text-[11px]'>
              {t.rich('account', {
                account: trader.account,
                mono: (chunks) => <span className={zText.mono}>{chunks}</span>
              })}
            </div>
          </div>
        </div>
        {trader.flow ? (
          <NetworkFlowSplit
            flow={trader.flow}
            totalLabel={t('paid', { name: trader.name })}
            agentName={agentShortName}
          />
        ) : (
          <StatTile label={t('received')} value={trader.received} />
        )}
        <div className='flex justify-end'>
          <Link
            href={buildTraderTradesHref(trader.id)}
            className={cn(
              TOUCH_TARGET,
              zText.link,
              'inline-flex items-center gap-1 text-[12px] font-semibold'
            )}
          >
            {t('viewTrades')}
            <Icons.arrowRight size={14} />
          </Link>
        </div>
      </ZCardBody>
    </ZCard>
  );
}
