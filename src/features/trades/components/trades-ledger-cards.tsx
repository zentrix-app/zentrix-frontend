'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZPill, zText } from '@/components/zentrix/primitives';
import { tradeDetailHref } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { DEFAULT_TRADE_CURRENCY, NO_ACCOUNT_PLACEHOLDER, TRADE_TYPE_CLAWBACK } from '../constants';
import { formatDateTime } from '@/lib/format-date';
import { listedAmount, unsettledLabelKey } from '../ledger';
import { TradeMemberTierEnum, type TradeListItem, type TradeTypeFilterEnum } from '../types';
import { RowSharePills } from './share-state-pills';
import { TIER_LABEL_KEY, TIER_PILL_TONE } from './trades-ledger-filter-controls';

interface TradesLedgerCardsProps {
  trades: TradeListItem[];
  type: TradeTypeFilterEnum;
  // False with a backend that does not send the viewer's own share yet
  ownShares: boolean;
  showTrader: boolean;
}

/** Phone layout of the ledger: one tappable card per trade. */
export function TradesLedgerCards({ trades, type, ownShares, showTrader }: TradesLedgerCardsProps) {
  const t = useTranslations('trade.list');

  return (
    <ul className='divide-z-line-soft m-0 list-none divide-y p-0 min-[701px]:hidden'>
      {trades.map((item) => {
        const isClawback = item.type === TRADE_TYPE_CLAWBACK;
        const tierKey = item.traderTier && TIER_LABEL_KEY.get(item.traderTier);
        const tierTone = (item.traderTier && TIER_PILL_TONE.get(item.traderTier)) ?? 'neu';
        const pendingKey = unsettledLabelKey(item);

        return (
          <li key={`${item.type}-${item.ticket}`}>
            <Link
              href={tradeDetailHref(item.ticket)}
              className='active:bg-z-hover focus-visible:outline-z-primary flex items-center gap-3 px-4 py-3.5 focus-visible:outline-2 focus-visible:-outline-offset-2'
            >
              <div className='min-w-0 flex-1'>
                <div className='flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold'>
                  <span className='shrink-0'>{item.symbol}</span>
                  {isClawback && <ZPill tone='down'>{t('typeClawback')}</ZPill>}
                  <RowSharePills item={item} />
                </div>
                {showTrader && (
                  <div className='mt-1.5 flex items-center gap-2 text-[13px]'>
                    {/* The viewer's own trade comes without a name: the "you" pill says enough */}
                    {(item.traderName || item.traderTier !== TradeMemberTierEnum.SELF) && (
                      <span className='truncate'>
                        {item.traderName ||
                          t('unknownTrader', { account: item.tradingAccountNumber })}
                      </span>
                    )}
                    {tierKey && (
                      <ZPill tone={tierTone} className='h-5 px-2 text-[11px]'>
                        {t(tierKey)}
                      </ZPill>
                    )}
                  </div>
                )}
                <div className='num text-z-muted mt-1 text-[12px]'>
                  {item.closeTime ? formatDateTime(item.closeTime) : NO_ACCOUNT_PLACEHOLDER}
                </div>
                <div className={cn(zText.mono, 'text-z-muted mt-0.5 truncate text-[12px]')}>
                  {`#${item.ticket} · ${item.tradingAccountNumber}`}
                </div>
              </div>
              <div className='num shrink-0 text-right'>
                <div
                  className={cn(
                    'text-[16px] font-bold',
                    isClawback ? 'text-z-down-text' : 'text-z-up-text'
                  )}
                >
                  {pendingKey ? (
                    <span className='text-z-muted text-[13px] font-normal'>{t(pendingKey)}</span>
                  ) : (
                    <>
                      {formatSigned(listedAmount(item, type, ownShares))}{' '}
                      <span className='text-[12px] font-medium'>{DEFAULT_TRADE_CURRENCY}</span>
                    </>
                  )}
                </div>
                <div className='text-z-muted mt-1 text-[12px]'>
                  {t('lots', { lots: formatAmount(item.lots) })}
                </div>
              </div>
              <Icons.zChevronRight size={16} className='text-z-muted shrink-0' />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
