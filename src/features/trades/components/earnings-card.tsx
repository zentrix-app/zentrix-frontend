'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZLoadError } from '@/components/zentrix/load-error';
import { AutoCount } from '@/components/zentrix/motion';
import { ZCard, ZCardBody, ZCardHeader, ZSegmented, zText } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppUser } from '@/lib/auth';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { PersonaTier } from '@/lib/view-persona';
import { DEFAULT_EARNINGS_DAYS, DEFAULT_TRADE_CURRENCY, EARNINGS_PERIODS } from '../constants';
import type { EarningsSummary } from '../earnings-types';
import { useEarningsSummary } from '../queries';
import { EarningsSplit } from './earnings-split';

interface EarningsCardProps {
  // Null when the server could not load it; the card then loads it itself
  initial: EarningsSummary | null;
}

function Figure({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className='min-w-0'>
      <div className='text-z-muted text-[12px]'>{label}</div>
      <div className={cn('num mt-0.5 text-[16px] font-semibold', className)}>{value}</div>
    </div>
  );
}

function EarningsBody({ summary }: { summary: EarningsSummary }) {
  const t = useTranslations('trade.earnings');
  const { mine, days, sum } = summary;
  const isTrader = summary.role === PersonaTier.F2;
  const split = summary.trades > 0 ? sum : null;

  return (
    <div className={cn('grid gap-6 max-[700px]:gap-4', split && 'min-[900px]:grid-cols-2')}>
      <div className='flex min-w-0 flex-col gap-4'>
        <div>
          <div className={zText.eyebrow}>{t('period', { days })}</div>
          <div className='mt-1 flex flex-wrap items-baseline gap-x-2.5'>
            <span
              className={cn(
                zText.big,
                'max-[700px]:text-[34px]',
                mine.net > 0 && 'text-z-primary-text',
                mine.net < 0 && 'text-z-down-text'
              )}
            >
              <AutoCount text={mine.net < 0 ? formatSigned(mine.net) : formatAmount(mine.net)} />
            </span>
            <span className={zText.unit}>{DEFAULT_TRADE_CURRENCY}</span>
          </div>
          {summary.trades === 0 && <p className='text-z-muted m-0 mt-1 text-[13px]'>{t('none')}</p>}
        </div>
        <div className='border-z-line-soft grid auto-cols-fr grid-flow-col gap-3 border-t pt-4'>
          <Figure label={t('held')} value={formatAmount(mine.held)} />
          <Figure label={t('released')} value={formatAmount(mine.released)} />
          {mine.recalled > 0 && (
            <Figure
              label={t('recalled')}
              value={formatSigned(-mine.recalled)}
              className='text-z-down-text'
            />
          )}
        </div>
        {isTrader && summary.trades > 0 && (
          <p className='num text-z-text2 m-0 text-[13px]'>
            {t('volume', { trades: summary.trades, lots: formatAmount(summary.lots) })}
            {summary.perLot !== null &&
              ` · ${t('perLot', { amount: formatAmount(summary.perLot) })}`}
          </p>
        )}
      </div>
      {split && <EarningsSplit role={summary.role} sum={split} />}
    </div>
  );
}

/** The viewer's own money of a period, and how it was cut from what the broker paid. */
export function EarningsCard({ initial }: EarningsCardProps) {
  const t = useTranslations('trade.earnings');
  const { user } = useAppUser();
  const [days, setDays] = React.useState<number>(DEFAULT_EARNINGS_DAYS);
  const { data, error, isPlaceholderData, refetch } = useEarningsSummary(
    user?.tenantUserId,
    days,
    initial
  );

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          <ZSegmented
            ariaLabel={t('periodAria')}
            value={String(days)}
            onValueChange={(value) => setDays(Number(value))}
            options={EARNINGS_PERIODS.map((period) => ({
              value: String(period),
              label: t('periodOption', { days: period })
            }))}
          />
        }
      />
      <ZCardBody
        aria-busy={isPlaceholderData}
        className={cn('transition-opacity duration-150', isPlaceholderData && 'opacity-60')}
      >
        {error ? (
          <ZLoadError error={error} onRetry={() => void refetch()} />
        ) : data ? (
          <EarningsBody summary={data} />
        ) : (
          <div className='flex flex-col gap-4'>
            <Skeleton className='h-14 w-52' />
            <Skeleton className='h-12 w-full' />
          </div>
        )}
      </ZCardBody>
    </ZCard>
  );
}
