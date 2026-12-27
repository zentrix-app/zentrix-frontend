import { useTranslations } from 'next-intl';
import { ZPill } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { PersonaTier } from '@/lib/view-persona';
import { DEFAULT_TRADE_CURRENCY, TRADE_TYPE_CLAWBACK } from '../constants';
import { unsettledLabelKey } from '../ledger';
import type { TradeListItem } from '../types';
import { ShareStatePill } from './share-state';

interface OwnAmountProps {
  item: TradeListItem;
}

const amountClass = (amount: number): string =>
  cn(
    'font-bold',
    amount > 0 && 'text-z-primary-text',
    amount < 0 && 'text-z-down-text',
    amount === 0 && 'text-z-muted'
  );

/** The amount the viewer's share was cut from; an F2 is shown nothing. */
function ShareBasis({ item }: OwnAmountProps) {
  const t = useTranslations('trade.share');
  const { split, viewerRole, type } = item;
  if (!split) return null;
  const clawback = type === TRADE_TYPE_CLAWBACK;
  const amount = formatAmount(Math.abs(viewerRole === PersonaTier.F0 ? split.total : split.branch));
  if (viewerRole === PersonaTier.F0) {
    return <div>{t(clawback ? 'brokerRecalled' : 'brokerPaid', { amount })}</div>;
  }
  return <div>{t(clawback ? 'branchRecalled' : 'branchReceived', { amount })}</div>;
}

/** The viewer's own amount first, what it is a part of under it. */
export function OwnAmount({ item }: OwnAmountProps) {
  const t = useTranslations('trade');
  const { mine } = item;
  const pendingKey = unsettledLabelKey(item);
  if (pendingKey)
    return <span className='text-z-muted font-normal'>{t(`list.${pendingKey}`)}</span>;
  if (!mine) return null;

  return (
    <>
      <div className={amountClass(mine.net)}>
        {formatSigned(mine.net)}{' '}
        <span className='text-[12px] font-medium'>{DEFAULT_TRADE_CURRENCY}</span>
      </div>
      <div className='text-z-muted text-[12px] font-normal'>
        <ShareBasis item={item} />
        {mine.recalled > 0 && (
          <div>{t('share.recalledPart', { amount: formatAmount(mine.recalled) })}</div>
        )}
      </div>
    </>
  );
}

/** State of the viewer's money in a list row; empty while the split is not posted. */
export function OwnState({ item }: OwnAmountProps) {
  const t = useTranslations('trade.share');
  if (!item.mine || unsettledLabelKey(item)) return null;
  // The amount is already taken off the trade it belongs to
  if (item.type === TRADE_TYPE_CLAWBACK) {
    return <ZPill>{t('countedInTrade')}</ZPill>;
  }
  return <ShareStatePill mine={item.mine} />;
}
