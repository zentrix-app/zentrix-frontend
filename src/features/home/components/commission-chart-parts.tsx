import * as React from 'react';
import { useTranslations } from 'next-intl';

import { cn } from '@/lib/utils';
import type { CommissionPoint } from '../types';
import {
  CHART_HEIGHT as H,
  CHART_WIDTH as W,
  DOT_TOP_BOUNDS,
  labelTransform,
  xPercent
} from './commission-chart-utils';

const GRID_LINE_CLASSES = [
  'border-z-line border-t border-dashed',
  'border-z-line border-t border-dashed',
  'border-z-line border-t border-dashed',
  'border-z-line2 border-t'
] as const;

const INSTANT_TRANSITION = 'transition-none';

export function ChartEmptyState() {
  const t = useTranslations('home.commission');
  return (
    <div className='flex h-[236px] w-full flex-col items-center justify-center text-center'>
      <p className='text-z-muted text-sm'>{t('empty')}</p>
    </div>
  );
}

export function ChartGridLines() {
  return (
    <div className='absolute inset-[0_0_36px_0] flex flex-col justify-between' aria-hidden='true'>
      {GRID_LINE_CLASSES.map((className, index) => (
        <div key={index} className={className} />
      ))}
    </div>
  );
}

interface ChartCurvesProps {
  gradientId: string;
  area: string;
  line: string;
  previousLine: string;
  ariaLabel: string;
}

export function ChartCurves({ gradientId, area, line, previousLine, ariaLabel }: ChartCurvesProps) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio='none'
      className='absolute top-0 left-0 h-[200px] w-full overflow-visible'
      role='img'
      aria-label={ariaLabel}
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
  );
}

interface ChartCursorProps {
  left: string;
  top: number;
  isInstant: boolean;
}

/** Crosshair line and active dot; zero transition latency while hovering and on initial mount. */
export function ChartCursor({ left, top, isInstant }: ChartCursorProps) {
  const dotTop = Math.max(DOT_TOP_BOUNDS.min, Math.min(DOT_TOP_BOUNDS.max, top));
  return (
    <>
      <div
        className={cn(
          'border-z-primary-line pointer-events-none absolute top-0 bottom-9 border-l will-change-[left]',
          isInstant ? INSTANT_TRANSITION : 'transition-[left] duration-200 ease-out'
        )}
        style={{ left }}
        aria-hidden='true'
      />
      <span
        className={cn(
          'bg-z-primary pointer-events-none absolute -mt-1.5 -ml-1.5 size-3 rounded-full shadow-[0_0_0_4px_var(--z-primary-soft),inset_0_0_0_2px_var(--z-surface)] will-change-[left,top]',
          isInstant ? INSTANT_TRANSITION : 'transition-[left,top] duration-200 ease-out'
        )}
        style={{ left, top: `${dotTop}px` }}
        aria-hidden='true'
      />
    </>
  );
}

interface ChartAxisLabelsProps {
  points: CommissionPoint[];
  hoverIndex: number | null;
  todayLabel: string;
}

export function ChartAxisLabels({ points, hoverIndex, todayLabel }: ChartAxisLabelsProps) {
  return (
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
          {p.isToday ? todayLabel : p.date}
        </span>
      ))}
    </div>
  );
}
