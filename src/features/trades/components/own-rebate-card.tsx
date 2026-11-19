import { getTranslations } from 'next-intl/server';
import { ZCard, ZCardBody, ZCardHeader, ZKv, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { OwnTradeDetail } from '../api/types';
import { formatTradeDateTime } from '../lib/format';

interface OwnRebateCardProps {
  trade: OwnTradeDetail;
}

// F2 replaces the split diagram with a plain breakdown of their own rebate
export async function OwnRebateCard({ trade }: OwnRebateCardProps) {
  const t = await getTranslations('trade.rebate');
  const final = trade.rebate - trade.rebateClawback;

  return (
    <ZCard span={8} aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-5'>
        <p className='text-z-text2 m-0 text-[12px]'>
          {t('intro', { broker: trade.broker, volume: formatAmount(trade.volume) })}
        </p>
        <div className='grid gap-5 min-[700px]:grid-cols-2'>
          <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
            <ZKv className='text-[12px]' label={t('symbol')} value={trade.symbol} />
            <ZKv
              className='text-[12px]'
              label={t('volume')}
              value={t('volumeValue', { volume: formatAmount(trade.volume) })}
            />
            <ZKv
              className='text-[12px]'
              label={t('account')}
              value={<span className={zText.mono}>{trade.mt5Account}</span>}
            />
            <ZKv
              className='text-[12px]'
              label={t('closedAt')}
              value={formatTradeDateTime(trade.closedAt)}
            />
          </div>
          <div className='border-z-line rounded-[14px] border px-3.5 py-1'>
            <ZKv
              className='text-[12px]'
              label={t('before')}
              value={`${formatAmount(trade.rebate)} ${trade.currency}`}
            />
            {trade.clawback && (
              <ZKv
                className='text-[12px] [&>span:last-child]:text-z-down-text'
                label={
                  <span className='flex flex-wrap items-center gap-1.5'>
                    {t('clawback')}
                    <ZPill tone='warn' className='h-5 text-[11px]'>
                      {t('clawbackRate', { rate: trade.clawback.ratePercent })}
                    </ZPill>
                  </span>
                }
                value={formatSigned(-trade.rebateClawback)}
              />
            )}
            <ZKv
              className={cn(
                '[&>span:first-child]:text-z-fg [&>span:first-child]:font-semibold',
                '[&>span:last-child]:text-z-primary-text [&>span:last-child]:text-[18px] [&>span:last-child]:font-extrabold'
              )}
              label={t('after')}
              value={`${formatAmount(final)} ${trade.currency}`}
            />
          </div>
        </div>
        <p className='text-z-muted m-0 text-[11px]'>{t('note')}</p>
      </ZCardBody>
    </ZCard>
  );
}
