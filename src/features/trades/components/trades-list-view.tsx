import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZPill,
  zText
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { DEFAULT_TRADE_CURRENCY, TRADE_TYPE_CLAWBACK } from '../constants';
import { formatTradeDateTime } from '../format';
import type { TradeListItem } from '../types';

interface TradesListViewProps {
  trades: TradeListItem[];
}

export async function TradesListView({ trades }: TradesListViewProps) {
  const t = await getTranslations('trade.list');

  return (
    <PageContainer pageTitle={t('title')} pageDescription={t('description')}>
      <ZCard>
        <ZCardHeader title={t('title')} />
        <ZCardBody className='p-0'>
          <div className='overflow-x-auto'>
            <table className='w-full border-collapse text-left text-[13px]'>
              <thead>
                <tr className='border-z-line text-z-muted border-b text-[11px] font-semibold uppercase'>
                  <th className='px-5 py-3'>{t('ticket')}</th>
                  <th className='px-4 py-3'>{t('symbol')}</th>
                  <th className='px-4 py-3'>{t('account')}</th>
                  <th className='px-4 py-3 text-right'>{t('volume')}</th>
                  <th className='px-4 py-3 text-right'>{t('rebate')}</th>
                  <th className='px-4 py-3'>{t('closedAt')}</th>
                  <th className='px-5 py-3 text-right' />
                </tr>
              </thead>
              <tbody className='divide-z-line divide-y'>
                {trades.map((item) => {
                  const isClawback = item.type === TRADE_TYPE_CLAWBACK;
                  return (
                    <tr key={`${item.type}-${item.ticket}`} className='hover:bg-z-hover'>
                      <td className={cn(zText.mono, 'px-5 py-3.5 font-semibold')}>
                        <Link
                          href={`${ROUTES.DASHBOARD.TRADES}/${encodeURIComponent(item.ticket)}`}
                          className={zText.link}
                        >
                          {`#${item.ticket}`}
                        </Link>
                      </td>
                      <td className='px-4 py-3.5'>
                        <span className='flex items-center gap-2 font-semibold'>
                          <span>{item.symbol}</span>
                          <ZPill tone={isClawback ? 'down' : 'up'}>
                            {isClawback ? t('typeClawback') : t('typeTrade')}
                          </ZPill>
                        </span>
                      </td>
                      <td className={cn(zText.mono, 'text-z-muted px-4 py-3.5')}>
                        {item.tradingAccountNumber}
                      </td>
                      <td className='num px-4 py-3.5 text-right'>{formatAmount(item.lots)}</td>
                      <td
                        className={cn(
                          'num px-4 py-3.5 text-right font-semibold',
                          isClawback ? 'text-z-down-text' : 'text-z-up-text'
                        )}
                      >
                        {formatSigned(item.rebateUsd)} {DEFAULT_TRADE_CURRENCY}
                      </td>
                      <td className='text-z-muted px-4 py-3.5'>
                        {item.closeTime ? formatTradeDateTime(item.closeTime) : '—'}
                      </td>
                      <td className='px-5 py-3.5 text-right'>
                        <ZButton asChild size='sm'>
                          <Link
                            href={`${ROUTES.DASHBOARD.TRADES}/${encodeURIComponent(item.ticket)}`}
                          >
                            {t('viewDetail')}
                            <Icons.zChevronRight size={14} />
                          </Link>
                        </ZButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ZCardBody>
      </ZCard>
    </PageContainer>
  );
}
