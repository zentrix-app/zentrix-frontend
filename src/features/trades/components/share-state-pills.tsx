import { useTranslations } from 'next-intl';
import { ZPill } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { SHARE_STATE_TONE, TRADE_STATUS_TONE, TRADE_TYPE_CLAWBACK } from '../constants';
import { isPartlyRecalled, shareStateOf, unsettledLabelKey } from '../ledger';
import { ShareState, TradeStatus, type TradeListItem } from '../types';

interface ShareStatePillsProps {
  state: ShareState;
  // Beside the state: a partly recalled share is still held or in the wallet
  recall?: TradeStatus;
  className?: string;
}

/** Where the viewer's money of a trade is. */
export function ShareStatePills({ state, recall, className }: ShareStatePillsProps) {
  const t = useTranslations('trade');
  return (
    <span className={cn('flex flex-wrap items-center gap-1.5', className)}>
      <ZPill tone={SHARE_STATE_TONE[state]} dot className='tracking-normal'>
        {t(`list.shareState.${state}`)}
      </ZPill>
      {recall && (
        <ZPill tone={TRADE_STATUS_TONE[recall]} className='tracking-normal'>
          {t(`status.${recall}`)}
        </ZPill>
      )}
    </span>
  );
}

/** The same for a row of the list; a recall row and an unsettled trade already say what they are. */
export function RowSharePills({ item, className }: { item: TradeListItem; className?: string }) {
  const state = shareStateOf(item);
  if (!state || item.type === TRADE_TYPE_CLAWBACK || unsettledLabelKey(item)) return null;
  return (
    <ShareStatePills
      state={state}
      recall={isPartlyRecalled(item) ? TradeStatus.PARTIAL_CLAWBACK : undefined}
      className={className}
    />
  );
}
