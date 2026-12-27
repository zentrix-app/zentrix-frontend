import { useTranslations } from 'next-intl';
import { ZPill } from '@/components/zentrix/primitives';
import { TRADE_STATUS_TONE } from '../constants';
import { recallStatus } from '../ledger';
import type { TradeListItem } from '../types';

interface RecallPillProps {
  item: TradeListItem;
  className?: string;
}

/** Status of a recalled trade as on its detail page: its amount depends on whether recalls are listed. */
export function RecallPill({ item, className }: RecallPillProps) {
  const t = useTranslations('trade.status');
  const status = recallStatus(item);
  if (!status) return null;
  return (
    <ZPill tone={TRADE_STATUS_TONE[status]} className={className}>
      {t(status)}
    </ZPill>
  );
}
