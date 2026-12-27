'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZTable, ZTd, ZTh, zText } from '@/components/zentrix/primitives';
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

interface TradesLedgerTableProps {
  trades: TradeListItem[];
  scope: TradeScope;
  showTraderColumn: boolean;
  showAccount: boolean;
  // False with a backend that does not send the viewer's own share yet
  ownShares: boolean;
}

/** Wide layout of the ledger; the ticket link covers its whole row. */
export function TradesLedgerTable({
  trades,
  scope,
  showTraderColumn,
  showAccount,
  ownShares
}: TradesLedgerTableProps) {
  const t = useTranslations('trade.list');

  return (
    <ZTable wrapperClassName='max-[700px]:hidden'>
      <thead>
        <tr>
          <ZTh>{t('ticket')}</ZTh>
          {showTraderColumn && <ZTh>{t('trader')}</ZTh>}
          <ZTh>{t('symbol')}</ZTh>
          <ZTh align='right'>{t('volume')}</ZTh>
          <ZTh align='right'>{t(ownShares ? 'own' : REBATE_LABEL_KEY[scope])}</ZTh>
          {ownShares && <ZTh>{t('state')}</ZTh>}
          <ZTh>{t('closedAt')}</ZTh>
        </tr>
      </thead>
      <tbody>
        {trades.map((item) => {
          const pendingKey = unsettledLabelKey(item);

          return (
            <tr key={`${item.type}-${item.ticket}`} className='relative'>
              <ZTd className={cn(zText.mono, 'font-semibold')}>
                <Link
                  href={tradeDetailHref(item.ticket)}
                  title={item.ticket}
                  className={cn(
                    zText.link,
                    "block max-w-[132px] truncate after:absolute after:inset-0 after:content-['']",
                    'focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-z-primary'
                  )}
                >
                  {`#${item.ticket}`}
                </Link>
                {showAccount && (
                  <div className='text-z-muted mt-0.5 font-normal'>{item.tradingAccountNumber}</div>
                )}
              </ZTd>

              {showTraderColumn && (
                <ZTd className='text-[13px] font-medium'>
                  <TraderName item={item} />
                </ZTd>
              )}

              <ZTd className='font-semibold'>{item.symbol}</ZTd>
              <ZTd align='right'>{item.lots > 0 && formatAmount(item.lots)}</ZTd>
              {ownShares ? (
                <>
                  <ZTd align='right'>
                    <OwnAmount item={item} />
                  </ZTd>
                  <ZTd>
                    <OwnState item={item} />
                  </ZTd>
                </>
              ) : (
                <ZTd
                  align='right'
                  className={cn(
                    'font-semibold',
                    item.type === TRADE_TYPE_CLAWBACK ? 'text-z-down-text' : 'text-z-up-text'
                  )}
                >
                  {pendingKey ? (
                    <span className='text-z-muted font-normal'>{t(pendingKey)}</span>
                  ) : (
                    <>
                      {formatSigned(item.rebateUsd)} {DEFAULT_TRADE_CURRENCY}
                    </>
                  )}
                </ZTd>
              )}
              <ZTd className='num text-z-muted'>
                {item.closeTime ? formatDateTime(item.closeTime) : NO_ACCOUNT_PLACEHOLDER}
              </ZTd>
            </tr>
          );
        })}
      </tbody>
    </ZTable>
  );
}
