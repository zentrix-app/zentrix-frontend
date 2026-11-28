'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { type ChartPoint, smoothPath, toChartPoints } from '@/components/zentrix/chart-utils';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { CommissionPoint } from '../types';

const W = 700;
const H = 200;
// Default value-axis ceiling; both series share the domain so they sit on the same scale
const DEFAULT_MAX = 800;

export type CommissionChartKind = 'commission' | 'rebate';

// Label namespace per chart kind (under `home`)
const LABELS: Record<CommissionChartKind, string> = {
  commission: 'commission',
  rebate: 'f2.rebate'
};

interface CommissionChartProps {
  points: CommissionPoint[];
  currency: string;
  max?: number;
  kind?: CommissionChartKind;
  // Straight segments avoid spline overshoot on step-like (cumulative) series
  curve?: 'smooth' | 'linear';
}

function linearPath(points: ChartPoint[]): string {
  return points
    .map(([x, y], i) => {
      const xVal = Number.isFinite(x) ? x.toFixed(1) : '0.0';
      const yVal = Number.isFinite(y) ? y.toFixed(1) : '0.0';
      return `${i ? 'L' : 'M'}${xVal} ${yVal}`;
    })
    .join(' ');
}

function xPercent(index: number, count: number): string {
  const val = (index / Math.max(1, count - 1)) * 100;
  return `${(Number.isFinite(val) ? val : 0).toFixed(2)}%`;
}

function labelTransform(index: number, count: number): string {
  if (index === 0) return 'translateX(0)';
  if (index === count - 1) return 'translateX(-100%)';
  return 'translateX(-50%)';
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
  const rafRef = React.useRef<number | null>(null);

  // Memoize heavy chart ceiling and Bézier path generation
  const { current, line, previousLine, area, peakIndex, peak } = React.useMemo(() => {
    const dataMax = Math.max(
      ...points.map((p) => p.value || 0),
      ...points.map((p) => p.previousValue || 0),
      0
    );
    const chartCeiling = Math.max(max ?? DEFAULT_MAX, Math.ceil(dataMax * 1.15));
    const domain = { min: 0, max: chartCeiling, padTop: 10, padBottom: 6 };

    const currentPts = toChartPoints(
      points.map((p) => p.value),
      W,
      H,
      domain
    );
    const prevPts = toChartPoints(
      points.map((p) => p.previousValue),
      W,
      H,
      domain
    );
    const toPath = curve === 'linear' ? linearPath : smoothPath;
    const linePath = toPath(currentPts);
    const prevLinePath = toPath(prevPts);
    const areaPath = `${linePath} L${W.toFixed(1)} ${H} L0 ${H} Z`;

    const bestIndex = points.reduce((best, p, i) => (p.value > points[best].value ? i : best), 0);
    return {
      current: currentPts,
      previous: prevPts,
      line: linePath,
      previousLine: prevLinePath,
      area: areaPath,
      peakIndex: bestIndex,
      peak: points[bestIndex]
    };
  }, [points, max, curve]);

  const ns = LABELS[kind];

  // Hovered day; falls back to the peak like the static design
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);
  const [isMounted, setIsMounted] = React.useState(false);
  const isHovering = hoverIndex !== null;
  const activeIndex = hoverIndex ?? peakIndex;
  const active = points[activeIndex] ?? peak;
  const activeLeft = xPercent(activeIndex, points.length);
  const activeTop =
    current[activeIndex] && Number.isFinite(current[activeIndex][1])
      ? Number(current[activeIndex][1].toFixed(1))
      : 0;
  const delta = (active?.value ?? 0) - (active?.previousValue ?? 0);
  // Keep the tooltip inside the card on the right half
  const flip = activeIndex / Math.max(1, points.length - 1) > 0.6;

  // Optimized pointer tracking with requestAnimationFrame to eliminate lag and frame drops
  const onPointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const box = e.currentTarget.getBoundingClientRect();
      const clientX = e.clientX;
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      rafRef.current = requestAnimationFrame(() => {
        const ratio = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
        const nextIndex = Math.round(ratio * (points.length - 1));
        setHoverIndex((prev) => (prev === nextIndex ? prev : nextIndex));
      });
    },
    [points.length]
  );

  const onPointerLeave = React.useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHoverIndex(null);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>): void => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const step = e.key === 'ArrowLeft' ? -1 : 1;
    setHoverIndex(Math.min(points.length - 1, Math.max(0, activeIndex + step)));
  };

  React.useEffect(() => {
    const timer = setTimeout(() => setIsMounted(true), 300);
    return () => {
      clearTimeout(timer);
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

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
          !isMounted || isHovering ? 'transition-none' : 'transition-[left] duration-200 ease-out'
        )}
        style={{ left: activeLeft }}
        aria-hidden='true'
      />
      {/* Active Dot: instantaneous tracking during hover & initial load without flying */}
      <span
        className={cn(
          'bg-z-primary pointer-events-none absolute -mt-1.5 -ml-1.5 size-3 rounded-full shadow-[0_0_0_4px_var(--z-primary-soft),inset_0_0_0_2px_var(--z-surface)] will-change-[left,top]',
          !isMounted || isHovering
            ? 'transition-none'
            : 'transition-[left,top] duration-200 ease-out'
        )}
        style={{ left: activeLeft, top: `${Math.max(4, Math.min(196, activeTop))}px` }}
        aria-hidden='true'
      />
      {/* Tooltip Card: GPU translate3d with zero jitter and no layout reflow */}
      <div
        role='status'
        aria-live='polite'
        className={cn(
          'bg-z-surface border-z-line shadow-z-pop pointer-events-none absolute top-0 left-0 rounded-xl border px-3 py-2 whitespace-nowrap will-change-transform',
          !isMounted || isHovering
            ? 'transition-none'
            : 'transition-transform duration-200 ease-out'
        )}
        style={{
          transform: flip
            ? `translate3d(calc(-100% - 14px), ${Math.max(0, activeTop - 10).toFixed(1)}px, 0)`
            : `translate3d(14px, ${Math.max(0, activeTop - 10).toFixed(1)}px, 0)`,
          left: activeLeft
        }}
      >
        <div className='text-z-muted text-[11px]'>
          {t('commission.tooltipDate', {
            weekday: t(`weekdays.${active.weekday}`),
            date: active.date
          })}
        </div>
        <div className='num text-[15px] font-bold'>
          {formatAmount(active.value)}{' '}
          <span className='text-z-muted text-[11px] font-medium'>{currency}</span>
        </div>
        <div className={cn('num text-[11px]', delta >= 0 ? 'text-z-up-text' : 'text-z-down-text')}>
          {t('commission.tooltipDelta', {
            delta: formatSigned(delta),
            date: active.previousDate
          })}
        </div>
      </div>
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
