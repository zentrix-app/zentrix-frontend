'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { tradeDetailHref } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import {
  DEFAULT_TRADE_CURRENCY,
  NO_ACCOUNT_PLACEHOLDER,
  REBATE_LABEL_KEY,
  TRADE_TYPE_CLAWBACK
} from '../constants';
import { formatDateTime } from '@/lib/format-date';
import { unsettledLabelKey } from '../ledger';
import type { TradeListItem, TradeScope } from '../types';
import { OwnAmount, OwnState } from './own-amount';
import { TraderName } from './trader-name';

interface TradesLedgerCardsProps {
  trades: TradeListItem[];
  scope: TradeScope;
  showTrader: boolean;
  showAccount: boolean;
  // False with a backend that does not send the viewer's own share yet
  ownShares: boolean;
}

/** Phone layout of the ledger: one tappable card per trade. */
export function TradesLedgerCards({
  trades,
  scope,
  showTrader,
  showAccount,
  ownShares
}: TradesLedgerCardsProps) {
  const t = useTranslations('trade.list');

  return (
    <ul className='divide-z-line-soft m-0 list-none divide-y p-0 min-[701px]:hidden'>
      {trades.map((item) => {
        const pendingKey = unsettledLabelKey(item);

        return (
          <li key={`${item.type}-${item.ticket}`}>
            <Link
              href={tradeDetailHref(item.ticket)}
              className='active:bg-z-hover focus-visible:outline-z-primary flex items-center gap-3 px-4 py-3.5 focus-visible:outline-2 focus-visible:-outline-offset-2'
            >
              <div className='min-w-0 flex-1'>
                <div className='text-[15px] font-semibold'>{item.symbol}</div>
                {showTrader && (
                  <div className='mt-0.5 text-[13px]'>
                    <TraderName item={item} />
                  </div>
                )}
                <div className='num text-z-muted mt-0.5 text-[12px]'>
                  {item.closeTime ? formatDateTime(item.closeTime) : NO_ACCOUNT_PLACEHOLDER}
                  {showAccount && ` · ${item.tradingAccountNumber}`}
                </div>
                {ownShares && (
                  <div className='mt-1.5'>
                    <OwnState item={item} />
                  </div>
                )}
              </div>
              <div className='num shrink-0 text-right'>
                {ownShares ? (
                  <div className='text-[16px]'>
                    <OwnAmount item={item} />
                  </div>
                ) : (
                  <>
                    <div className='text-z-muted text-[12px]'>{t(REBATE_LABEL_KEY[scope])}</div>
                    <div
                      className={cn(
                        'text-[16px] font-bold',
                        item.type === TRADE_TYPE_CLAWBACK ? 'text-z-down-text' : 'text-z-up-text'
                      )}
                    >
                      {pendingKey ? (
                        <span className='text-z-muted text-[13px] font-normal'>
                          {t(pendingKey)}
                        </span>
                      ) : (
                        <>
                          {formatSigned(item.rebateUsd)}{' '}
                          <span className='text-[12px] font-medium'>{DEFAULT_TRADE_CURRENCY}</span>
                        </>
                      )}
                    </div>
                  </>
                )}
                {item.lots > 0 && (
                  <div className='text-z-muted mt-0.5 text-[12px]'>
                    {t('lots', { lots: formatAmount(item.lots) })}
                  </div>
                )}
              </div>
              <Icons.zChevronRight size={16} className='text-z-muted shrink-0' />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
