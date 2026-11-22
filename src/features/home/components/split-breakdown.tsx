'use client';

import * as React from 'react';

import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

export type SplitKey = 'you' | 'f1' | 'f2';

export interface SplitPart {
  key: SplitKey;
  label: string;
  amount: number;
  pct: number;
}

interface SplitBreakdownProps {
  parts: SplitPart[];
  barAria: string;
  currency: string;
}

// Segment colour and its design opacity
const SEGMENT: Record<SplitKey, { className: string; opacity: number }> = {
  you: { className: 'bg-z-primary', opacity: 1 },
  f1: { className: 'bg-z-primary', opacity: 0.5 },
  f2: { className: 'bg-z-info', opacity: 0.75 }
};

export function SplitBreakdown({ parts, barAria, currency }: SplitBreakdownProps) {
  const [active, setActive] = React.useState<SplitKey | null>(null);

  const dim = (key: SplitKey): boolean => active !== null && active !== key;
  const activeIndex = parts.findIndex((p) => p.key === active);
  const activePart = activeIndex >= 0 ? parts[activeIndex] : null;
  // Centre of the hovered segment, in % of the bar
  const activeCenter =
    activeIndex >= 0
      ? parts.slice(0, activeIndex).reduce((sum, p) => sum + p.pct, 0) + parts[activeIndex].pct / 2
      : 0;

  return (
    <>
      <div className='relative' onPointerLeave={() => setActive(null)}>
        <div
          className='flex h-3.5 gap-[3px] overflow-hidden rounded-full'
          role='img'
          data-motion-wipe=''
          suppressHydrationWarning
          aria-label={barAria}
        >
          {parts.map((part) => (
            <span
              key={part.key}
              onPointerEnter={() => setActive(part.key)}
              className={cn(
                'cursor-pointer transition-opacity duration-150',
                SEGMENT[part.key].className
              )}
              style={{
                width: `${part.pct}%`,
                opacity: SEGMENT[part.key].opacity * (dim(part.key) ? 0.35 : 1)
              }}
            />
          ))}
        </div>
        {activePart && (
          <div
            className='bg-z-surface border-z-line shadow-z-pop pointer-events-none absolute bottom-[calc(100%+10px)] z-10 -translate-x-1/2 rounded-xl border px-3 py-2 whitespace-nowrap'
            style={{ left: `clamp(80px, ${activeCenter}%, calc(100% - 80px))` }}
          >
            <div className='text-z-muted text-[11px]'>{activePart.label}</div>
            <div className='num text-[15px] font-bold'>
              {formatAmount(activePart.amount)}{' '}
              <span className='text-z-muted text-[11px] font-medium'>{currency}</span>
            </div>
          </div>
        )}
      </div>
      <div className={cn('grid gap-4', parts.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
        {parts.map((part) => (
          <div
            key={part.key}
            onPointerEnter={() => setActive(part.key)}
            onPointerLeave={() => setActive(null)}
            className={cn('transition-opacity duration-150', dim(part.key) && 'opacity-45')}
          >
            <div className='text-z-muted flex items-center gap-2 text-[12px]'>
              <span
                className={cn('size-2.5 rounded-[3px]', SEGMENT[part.key].className)}
                style={{ opacity: SEGMENT[part.key].opacity }}
                aria-hidden='true'
              />
              {part.label}
            </div>
            <div className='num mt-1 text-[20px] font-bold'>{formatAmount(part.amount)}</div>
          </div>
        ))}
      </div>
    </>
  );
}
