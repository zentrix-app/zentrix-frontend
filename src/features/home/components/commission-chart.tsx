'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { formatAmount } from '@/lib/format-number';
import type { CommissionPoint } from '../types';
import { useCommissionChart } from './use-commission-chart';
import { CommissionChartTooltip } from './commission-chart-tooltip';
import {
  ChartAxisLabels,
  ChartCurves,
  ChartCursor,
  ChartEmptyState,
  ChartGridLines
} from './commission-chart-parts';
import {
  CHART_LABEL_NAMESPACES,
  type CommissionChartCurve,
  type CommissionChartKind
} from './commission-chart-utils';

export type { CommissionChartKind };

interface CommissionChartProps {
  points: CommissionPoint[];
  currency: string;
  max?: number;
  kind?: CommissionChartKind;
  // Straight segments avoid spline overshoot on step-like (cumulative) series
  curve?: CommissionChartCurve;
}

export function CommissionChart({
  points,
  currency,
  max,
  kind = 'commission',
  curve = 'smooth'
}: CommissionChartProps) {
  const t = useTranslations('home');
  const gradientId = React.useId();
  const chart = useCommissionChart(points, max, curve);
  const { active, activeIndex, activeLeft, activeTop, isInstant, peak } = chart;
  const ns = CHART_LABEL_NAMESPACES[kind];

  if (!active || points.length === 0) return <ChartEmptyState />;

  return (
    <div
      className='focus-visible:outline-z-primary relative mt-5 h-[236px] cursor-crosshair rounded-md focus-visible:outline-2 focus-visible:outline-offset-4'
      role='slider'
      suppressHydrationWarning
      tabIndex={0}
      aria-label={t(`${ns}.chartHint`)}
      aria-valuemin={0}
      aria-valuemax={points.length - 1}
      aria-valuenow={activeIndex}
      aria-valuetext={`${active.date}: ${formatAmount(active.value)} ${currency}`}
      onPointerMove={chart.onPointerMove}
      onPointerLeave={chart.onPointerLeave}
      onBlur={chart.onPointerLeave}
      onKeyDown={chart.onKeyDown}
    >
      <ChartGridLines />
      <ChartCurves
        gradientId={gradientId}
        area={chart.area}
        line={chart.line}
        previousLine={chart.previousLine}
        ariaLabel={t(`${ns}.chartAria`, {
          from: points[0]?.date ?? '',
          peak: formatAmount(peak.value),
          currency,
          peakDate: peak.date
        })}
      />
      <ChartCursor left={activeLeft} top={activeTop} isInstant={isInstant} />
      <CommissionChartTooltip
        point={active}
        currency={currency}
        left={activeLeft}
        top={activeTop}
        flip={chart.flip}
        isInstant={isInstant}
      />
      <ChartAxisLabels
        points={points}
        hoverIndex={chart.hoverIndex}
        todayLabel={t('commission.today')}
      />
    </div>
  );
}
