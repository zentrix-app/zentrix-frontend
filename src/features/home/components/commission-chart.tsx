'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { CommissionPoint } from '../types';
import { useChartHover } from './use-chart-hover';
import { CommissionChartTooltip } from './commission-chart-tooltip';
import {
  CHART_HEIGHT as H,
  CHART_LABEL_NAMESPACES,
  CHART_WIDTH as W,
  DOT_TOP_BOUNDS,
  TOOLTIP_FLIP_RATIO,
  type CommissionChartCurve,
  type CommissionChartKind,
  buildChartGeometry,
  labelTransform,
  xPercent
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

  // Memoize heavy chart ceiling and Bézier path generation
  const { current, line, previousLine, area, peakIndex, peak } = React.useMemo(
    () => buildChartGeometry(points, max, curve),
    [points, max, curve]
  );

  const ns = CHART_LABEL_NAMESPACES[kind];

  const { hoverIndex, isMounted, activeIndex, onPointerMove, onPointerLeave, onKeyDown } =
    useChartHover(points.length, peakIndex);
  const isHovering = hoverIndex !== null;
  const active = points[activeIndex] ?? peak;
  const activeLeft = xPercent(activeIndex, points.length);
  const activeTop =
    current[activeIndex] && Number.isFinite(current[activeIndex][1])
      ? Number(current[activeIndex][1].toFixed(1))
      : 0;
  const flip = activeIndex / Math.max(1, points.length - 1) > TOOLTIP_FLIP_RATIO;
  const isInstant = !isMounted || isHovering;

  if (!active || points.length === 0) {
    return (
      <div className='flex h-[236px] w-full flex-col items-center justify-center text-center'>
        <p className='text-z-muted text-sm'>Chưa có dữ liệu hoa hồng trong kỳ</p>
      </div>
    );
  }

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
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onBlur={onPointerLeave}
      onKeyDown={onKeyDown}
    >
      <div className='absolute inset-[0_0_36px_0] flex flex-col justify-between' aria-hidden='true'>
        <div className='border-z-line border-t border-dashed' />
        <div className='border-z-line border-t border-dashed' />
        <div className='border-z-line border-t border-dashed' />
        <div className='border-z-line2 border-t' />
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio='none'
        className='absolute top-0 left-0 h-[200px] w-full overflow-visible'
        role='img'
        aria-label={t(`${ns}.chartAria`, {
          from: points[0]?.date ?? '',
          peak: formatAmount(peak.value),
          currency,
          peakDate: peak.date
        })}
      >
        <defs>
          <linearGradient id={gradientId} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' style={{ stopColor: 'var(--z-primary)' }} stopOpacity={0.32} />
            <stop offset='1' style={{ stopColor: 'var(--z-primary)' }} stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={previousLine}
          fill='none'
          style={{ stroke: 'var(--z-muted)' }}
          strokeWidth={1.5}
          strokeDasharray='4 5'
          vectorEffect='non-scaling-stroke'
          opacity={0.7}
        />
        <path
          d={line}
          fill='none'
          style={{ stroke: 'var(--z-primary)' }}
          strokeWidth={2.5}
          vectorEffect='non-scaling-stroke'
          strokeLinejoin='round'
        />
      </svg>
      {/* Vertical crosshair line: zero transition latency while hovering and on initial mount */}
      <div
        className={cn(
          'border-z-primary-line pointer-events-none absolute top-0 bottom-9 border-l will-change-[left]',
          isInstant ? 'transition-none' : 'transition-[left] duration-200 ease-out'
        )}
        style={{ left: activeLeft }}
        aria-hidden='true'
      />
      {/* Active Dot: instantaneous tracking during hover & initial load without flying */}
      <span
        className={cn(
          'bg-z-primary pointer-events-none absolute -mt-1.5 -ml-1.5 size-3 rounded-full shadow-[0_0_0_4px_var(--z-primary-soft),inset_0_0_0_2px_var(--z-surface)] will-change-[left,top]',
          isInstant ? 'transition-none' : 'transition-[left,top] duration-200 ease-out'
        )}
        style={{
          left: activeLeft,
          top: `${Math.max(DOT_TOP_BOUNDS.min, Math.min(DOT_TOP_BOUNDS.max, activeTop))}px`
        }}
        aria-hidden='true'
      />
      <CommissionChartTooltip
        point={active}
        currency={currency}
        left={activeLeft}
        top={activeTop}
        flip={flip}
        isInstant={isInstant}
      />
      <div className='absolute right-0 bottom-0 left-0 h-5'>
        {points.map((p, i) => (
          <span
            key={p.date}
            className={cn(
              'num absolute text-[11px] whitespace-nowrap',
              hoverIndex === i ? 'text-z-fg font-semibold' : 'text-z-muted'
            )}
            style={{
              left: xPercent(i, points.length),
              transform: labelTransform(i, points.length)
            }}
          >
            {p.isToday ? t('commission.today') : p.date}
          </span>
        ))}
      </div>
    </div>
  );
}
