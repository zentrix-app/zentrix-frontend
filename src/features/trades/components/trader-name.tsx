import { useTranslations } from 'next-intl';
import { ZPill } from '@/components/zentrix/primitives';
import { TradeMemberTierEnum, type TradeListItem } from '../types';

interface TraderNameProps {
  item: TradeListItem;
}

/** Who placed the trade: their name, "you", or the account number. Only an F1 trading is marked. */
export function TraderName({ item }: TraderNameProps) {
  const t = useTranslations('trade.list');
  const name =
    item.traderTier === TradeMemberTierEnum.SELF
      ? t('tierSelf')
      : item.traderName || t('unknownTrader', { account: item.tradingAccountNumber });

  return (
    <span className='flex min-w-0 items-center gap-2'>
      <span className='truncate'>{name}</span>
      {item.traderTier === TradeMemberTierEnum.F1 && (
        <ZPill tone='pri' className='h-5 px-2 text-[11px]'>
          {t('tierF1')}
        </ZPill>
      )}
    </span>
  );
}
