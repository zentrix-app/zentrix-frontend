'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton, ZPill, ZTable, ZTd, ZTh, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { DEFAULT_TRADE_CURRENCY, TRADE_TYPE_CLAWBACK } from '../constants';
import { formatTradeDateTime } from '../format';
import type { TradeListItem } from '../types';
import { TIER_LABEL_KEY, TIER_PILL_TONE } from './trades-ledger-filter-controls';

interface TradesLedgerTableProps {
  trades: TradeListItem[];
  showTraderColumn: boolean;
  onSelectTrader: (traderId: string) => void;
}

export function TradesLedgerTable({
  trades,
  showTraderColumn,
  onSelectTrader
}: TradesLedgerTableProps) {
  const t = useTranslations('trade.list');

  return (
    <ZTable wrapperClassName='max-[700px]:hidden'>
      <thead>
        <tr>
          <ZTh>{t('ticket')}</ZTh>
          {showTraderColumn && <ZTh>{t('trader')}</ZTh>}
          <ZTh>{t('symbol')}</ZTh>
          <ZTh>{t('account')}</ZTh>
          <ZTh align='right'>{t('volume')}</ZTh>
          <ZTh align='right'>{t('rebate')}</ZTh>
          <ZTh>{t('closedAt')}</ZTh>
          <ZTh align='right' />
        </tr>
      </thead>
      <tbody>
        {trades.map((item) => {
          const isClawback = item.type === TRADE_TYPE_CLAWBACK;
          const tierKey = item.traderTier ? TIER_LABEL_KEY.get(item.traderTier) : undefined;
          const tierTone = item.traderTier ? (TIER_PILL_TONE.get(item.traderTier) ?? 'neu') : 'neu';

          return (
            <tr key={`${item.type}-${item.ticket}`}>
              <ZTd className={cn(zText.mono, 'font-semibold')}>
                <Link
                  href={`${ROUTES.DASHBOARD.TRADES}/${encodeURIComponent(item.ticket)}`}
                  className={zText.link}
                >
                  {`#${item.ticket}`}
                </Link>
              </ZTd>

              {showTraderColumn && (
                <ZTd>
                  <div className='flex items-center gap-2'>
                    {item.traderId ? (
                      <button
                        type='button'
                        onClick={() => onSelectTrader(item.traderId ?? '')}
                        className='text-z-fg hover:text-z-primary-text cursor-pointer text-left text-[13px] font-medium'
                      >
                        {item.traderName ||
                          t('unknownTrader', { account: item.tradingAccountNumber })}
                      </button>
                    ) : (
                      <span className='text-z-muted text-[13px]'>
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
                </ZTd>
              )}

              <ZTd>
                <span className='flex items-center gap-2 font-semibold'>
                  <span>{item.symbol}</span>
                  <ZPill tone={isClawback ? 'down' : 'up'}>
                    {isClawback ? t('typeClawback') : t('typeTrade')}
                  </ZPill>
                </span>
              </ZTd>

              <ZTd className={cn(zText.mono, 'text-z-muted')}>{item.tradingAccountNumber}</ZTd>
              <ZTd align='right'>{formatAmount(item.lots)}</ZTd>
              <ZTd
                align='right'
                className={cn('font-semibold', isClawback ? 'text-z-down-text' : 'text-z-up-text')}
              >
                {formatSigned(item.rebateUsd)} {DEFAULT_TRADE_CURRENCY}
              </ZTd>
              <ZTd className='text-z-muted'>
                {item.closeTime ? formatTradeDateTime(item.closeTime) : '—'}
              </ZTd>
              <ZTd align='right'>
                <ZButton asChild size='sm'>
                  <Link href={`${ROUTES.DASHBOARD.TRADES}/${encodeURIComponent(item.ticket)}`}>
                    {t('viewDetail')}
                    <Icons.zChevronRight size={14} />
                  </Link>
                </ZButton>
              </ZTd>
            </tr>
          );
        })}
      </tbody>
    </ZTable>
  );
}
