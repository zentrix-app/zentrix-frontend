import * as React from 'react';
import { useTranslations } from 'next-intl';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { CommissionSummary } from '../types';
import dynamic from 'next/dynamic';
import { Skeleton } from '@/components/ui/skeleton';
import type { CommissionChartKind } from './commission-chart';
import { TrendPill } from './trend-pill';

const CommissionChart = dynamic(
  () => import('./commission-chart').then((mod) => mod.CommissionChart),
  { loading: () => <Skeleton className='mt-5 h-[236px] w-full' /> }
);

interface CommissionCardProps {
  data: CommissionSummary;
  // Overrides for non-F0 roles; default to the F0 commission wording
  title?: string;
  subline?: React.ReactNode;
  chartKind?: CommissionChartKind;
  chartCurve?: 'smooth' | 'linear';
}

export function CommissionCard({
  data,
  title,
  subline,
  chartKind,
  chartCurve
}: CommissionCardProps) {
  const t = useTranslations('home');
  const heading = title ?? t('commission.title');
  // The overview covers one point per day, not a calendar month
  const days = data.points.length;

  return (
    <ZCard span={8} tint aria-label={heading} className='min-h-[394px] overflow-hidden'>
      <ZCardBody className='p-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className={cn(zText.eyebrow, 'flex items-center gap-2')}>
              <ZDot className='text-z-primary size-2' />
              {days > 0 ? `${heading} · ${t('commission.period', { count: days })}` : heading}
            </div>
            <div className='mt-2 flex flex-wrap items-baseline gap-3'>
              <AutoCount className={zText.big} text={formatAmount(data.total)} />
              <span className={zText.unit}>{data.currency}</span>
              {data.changePct !== null && (
                <TrendPill
                  text={`${formatPercent(data.changePct)} ${t('commission.vsPreviousMonth')}`}
                />
              )}
            </div>
            <div className='text-z-muted mt-1.5 text-[12px]'>
              {subline ??
                t.rich('commission.todayLine', {
                  today: formatSigned(data.today),
                  avg: formatAmount(data.avgPerDay),
                  b: (chunks) => <b className='num text-z-fg'>{chunks}</b>,
                  n: (chunks) => <span className='num'>{chunks}</span>
                })}
            </div>
          </div>
          <div className='flex gap-4 text-[12px]'>
            <span className='flex items-center gap-1.5'>
              <span className='bg-z-primary h-[3px] w-3.5 rounded-[2px]' aria-hidden='true' />
              {t('commission.period', { count: days })}
            </span>
            <span className='text-z-muted flex items-center gap-1.5'>
              <span className='border-z-muted w-3.5 border-t-2 border-dashed' aria-hidden='true' />
              {t('commission.legendPrevious')}
            </span>
          </div>
        </div>
        <CommissionChart
          points={data.points}
          currency={data.currency}
          max={data.chartMax}
          kind={chartKind}
          curve={chartCurve}
        />
      </ZCardBody>
    </ZCard>
  );
}
