import Link from 'next/link';
import { useTranslations } from 'next-intl';

import {
  ZCard,
  ZCardHeader,
  ZPill,
  ZTable,
  ZTd,
  ZTh,
  type ZTone
} from '@/components/zentrix/primitives';
import { tradeDetailHref } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { RecentTrade, RecentTradeStatus } from '../types';

interface RecentTradesTableProps {
  trades: RecentTrade[];
  className?: string;
}

const statusTone: Record<RecentTradeStatus, ZTone> = {
  received: 'up',
  clawback: 'down',
  partialClawback: 'warn',
  pending: 'warn',
  failed: 'down'
};

// The amount is not known until the commission is posted, so 0 would be misleading
const isUnsettled = (trade: RecentTrade): boolean =>
  trade.rebate === 0 && (trade.status === 'pending' || trade.status === 'failed');

export function RecentTradesTable({ trades, className }: RecentTradesTableProps) {
  const t = useTranslations('home.f2.trades');

  return (
    <ZCard span={8} aria-label={t('title')} className={className}>
      <ZCardHeader
        title={t('title')}
        action={<span className='text-z-muted text-[12px]'>{t('hint')}</span>}
      />
      <div className='mt-2'>
        <ZTable>
          <thead>
            <tr>
              <ZTh>{t('colTicket')}</ZTh>
              <ZTh>{t('colAccount')}</ZTh>
              <ZTh>{t('colSymbol')}</ZTh>
              <ZTh align='right'>{t('colLot')}</ZTh>
              <ZTh>{t('colClosed')}</ZTh>
              <ZTh align='right'>{t('colRebate')}</ZTh>
              <ZTh>{t('colStatus')}</ZTh>
            </tr>
          </thead>
          <tbody>
            {trades.length === 0 && (
              <tr>
                <ZTd colSpan={7} className='text-z-muted text-center text-[12px]'>
                  {t('empty')}
                </ZTd>
              </tr>
            )}
            {trades.map((trade) => (
              <tr key={trade.id}>
                <ZTd className='font-mono text-[12.5px]'>
                  {trade.detailTicket ? (
                    <Link
                      href={tradeDetailHref(trade.detailTicket)}
                      className='text-z-primary-text hover:text-z-fg font-semibold'
                      aria-label={t('detailAria', { ticket: trade.ticket })}
                    >
                      {trade.ticket}
                    </Link>
                  ) : (
                    trade.ticket
                  )}
                </ZTd>
                <ZTd className='text-z-text2 font-mono text-[12.5px]'>{trade.account}</ZTd>
                <ZTd className={cn(!trade.symbol && 'text-z-muted')}>
                  {trade.symbol ?? t('clawbackSymbol')}
                </ZTd>
                <ZTd align='right' className={cn(trade.lots === undefined && 'text-z-muted')}>
                  {trade.lots === undefined ? '—' : formatAmount(trade.lots)}
                </ZTd>
                <ZTd className='num text-z-text2'>{trade.closedAt}</ZTd>
                <ZTd
                  align='right'
                  className={cn(
                    'font-bold',
                    trade.rebate < 0 ? 'text-z-down-text' : 'text-z-up-text',
                    isUnsettled(trade) && 'text-z-muted'
                  )}
                >
                  {isUnsettled(trade) ? '—' : formatSigned(trade.rebate)}
                </ZTd>
                <ZTd>
                  <ZPill tone={statusTone[trade.status]}>{t(`status.${trade.status}`)}</ZPill>
                </ZTd>
              </tr>
            ))}
          </tbody>
        </ZTable>
      </div>
    </ZCard>
  );
}
