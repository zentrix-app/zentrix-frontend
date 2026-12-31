'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton, ZPill, ZTable, ZTd, ZTh, zText } from '@/components/zentrix/primitives';
import { tradeDetailHref } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { DEFAULT_TRADE_CURRENCY, TRADE_TYPE_CLAWBACK } from '../constants';
import { formatDateTime } from '@/lib/format-date';
import { amountLabelKey, listedAmount, unsettledLabelKey } from '../ledger';
import {
  TradeMemberTierEnum,
  type TradeListItem,
  type TradeMemberOption,
  type TradeScope,
  type TradeTypeFilterEnum
} from '../types';
import { RowSharePills } from './share-state-pills';
import { TIER_LABEL_KEY, TIER_PILL_TONE } from './trades-ledger-filter-controls';

interface TradesLedgerTableProps {
  trades: TradeListItem[];
  scope: TradeScope;
  type: TradeTypeFilterEnum;
  // False with a backend that does not send the viewer's own share yet
  ownShares: boolean;
  // Whom the member filter offers
  memberById: ReadonlyMap<string, TradeMemberOption>;
  showTraderColumn: boolean;
  onSelectTrader: (traderId: string) => void;
}

export function TradesLedgerTable({
  trades,
  scope,
  type,
  ownShares,
  memberById,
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
          <ZTh align='right'>{t(amountLabelKey(scope, ownShares))}</ZTh>
          <ZTh>{t('closedAt')}</ZTh>
          <ZTh align='right' />
        </tr>
      </thead>
      <tbody>
        {trades.map((item) => {
          const isClawback = item.type === TRADE_TYPE_CLAWBACK;
          const tierKey = item.traderTier ? TIER_LABEL_KEY.get(item.traderTier) : undefined;
          const tierTone = item.traderTier ? (TIER_PILL_TONE.get(item.traderTier) ?? 'neu') : 'neu';
          const pendingKey = unsettledLabelKey(item);
          // The viewer's own trade comes without a name: the "you" pill says enough
          const showName = item.traderName || item.traderTier !== TradeMemberTierEnum.SELF;

          return (
            <tr key={`${item.type}-${item.ticket}`}>
              <ZTd className={cn(zText.mono, 'font-semibold')}>
                <Link href={tradeDetailHref(item.ticket)} className={zText.link}>
                  {`#${item.ticket}`}
                </Link>
              </ZTd>

              {showTraderColumn && (
                <ZTd>
                  <div className='flex items-center gap-2'>
                    {item.traderId && memberById.has(item.traderId) ? (
                      <button
                        type='button'
                        onClick={() => onSelectTrader(item.traderId ?? '')}
                        className='text-z-fg hover:text-z-primary-text cursor-pointer text-left text-[13px] font-medium'
                      >
                        {item.traderName ||
                          t('unknownTrader', { account: item.tradingAccountNumber })}
                      </button>
                    ) : (
                      showName && (
                        <span className='text-z-muted text-[13px]'>
                          {item.traderName ||
                            t('unknownTrader', { account: item.tradingAccountNumber })}
                        </span>
                      )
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
                {/* On its own line: beside the type it would push the table past its card */}
                <RowSharePills item={item} className='mt-1' />
              </ZTd>

              <ZTd className={cn(zText.mono, 'text-z-muted')}>{item.tradingAccountNumber}</ZTd>
              <ZTd align='right'>{formatAmount(item.lots)}</ZTd>
              <ZTd
                align='right'
                className={cn('font-semibold', isClawback ? 'text-z-down-text' : 'text-z-up-text')}
              >
                {pendingKey ? (
                  <span className='text-z-muted font-normal'>{t(pendingKey)}</span>
                ) : (
                  <>
                    {formatSigned(listedAmount(item, type, ownShares))} {DEFAULT_TRADE_CURRENCY}
                  </>
                )}
              </ZTd>
              <ZTd className='text-z-muted'>
                {item.closeTime ? formatDateTime(item.closeTime) : '—'}
              </ZTd>
              <ZTd align='right'>
                <ZButton asChild size='sm'>
                  <Link href={tradeDetailHref(item.ticket)}>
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
