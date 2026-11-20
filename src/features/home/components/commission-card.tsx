import * as React from 'react';
import { getTranslations } from 'next-intl/server';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZDot, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { CommissionSummary } from '../api/types';
import dynamic from 'next/dynamic';
import { Icons } from '@/components/icons';
import type { CommissionChartKind } from './commission-chart';

const CommissionChart = dynamic(
  () => import('./commission-chart').then((mod) => mod.CommissionChart),
  {
    loading: () => (
      <div className='bg-z-surface2/50 flex h-48 w-full animate-pulse items-center justify-center rounded-xl'>
        <Icons.spinner className='size-6 animate-spin text-muted-foreground' />
      </div>
    )
  }
);

interface CommissionCardProps {
  data: CommissionSummary;
  month: number;
  previousMonth: number;
  // Overrides for non-F0 roles; default to the F0 commission wording
  title?: string;
  subline?: React.ReactNode;
  chartKind?: CommissionChartKind;
  chartCurve?: 'smooth' | 'linear';
}

export async function CommissionCard({
  data,
  month,
  previousMonth,
  title,
  subline,
  chartKind,
  chartCurve
}: CommissionCardProps) {
  const t = await getTranslations('home');
  const heading = title ?? t('commission.title');

  return (
    <ZCard span={8} tint aria-label={heading}>
      <ZCardBody className='p-6'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div>
            <div className={cn(zText.eyebrow, 'flex items-center gap-2')}>
              <ZDot className='text-z-primary size-2' />
              {heading}
            </div>
            <div className='mt-2 flex flex-wrap items-baseline gap-3'>
              <AutoCount className={zText.big} text={formatAmount(data.total)} />
              <span className={zText.unit}>{data.currency}</span>
              <ZPill tone='up'>
                ▲ {formatPercent(data.changePct)} {t('vsMonth', { month: previousMonth })}
              </ZPill>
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
              {t('commission.legendCurrent', { month })}
            </span>
            <span className='text-z-muted flex items-center gap-1.5'>
              <span className='border-z-muted w-3.5 border-t-2 border-dashed' aria-hidden='true' />
              {t('commission.legendPrevious', { month: previousMonth })}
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
