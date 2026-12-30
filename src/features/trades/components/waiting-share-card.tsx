import { getTranslations } from 'next-intl/server';
import { ZCard, ZCardBody, ZCardHeader } from '@/components/zentrix/primitives';
import { TradeScope, type TradeView } from '../types';

interface WaitingShareCardProps {
  trade: TradeView;
}

/** Stands in for the split of a trade that has paid nobody yet. */
export async function WaitingShareCard({ trade }: WaitingShareCardProps) {
  const t = await getTranslations('trade');
  const isOwn = trade.scope === TradeScope.OWN;
  const title = isOwn ? t('rebate.title') : t('flow.title');

  return (
    <ZCard span={8} aria-label={title}>
      <ZCardHeader title={title} />
      <ZCardBody>
        <p className='text-z-text2 m-0 text-[13px]'>
          {isOwn ? t('waiting.own') : t('waiting.text')}
        </p>
      </ZCardBody>
    </ZCard>
  );
}
