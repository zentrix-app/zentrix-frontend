import * as React from 'react';

import { cn } from '@/lib/utils';

/* ---------- Grid ---------- */

const spanClass = {
  3: 'min-[1181px]:col-span-3',
  4: 'min-[1181px]:col-span-4',
  5: 'min-[1181px]:col-span-5',
  6: 'min-[1181px]:col-span-6',
  7: 'min-[1181px]:col-span-7',
  8: 'min-[1181px]:col-span-8',
  12: 'min-[1181px]:col-span-12'
} as const;

export type ZSpan = keyof typeof spanClass;

// Narrower than this, spans stack in one column; keep in sync with spanClass
export const Z_GRID_COLUMNS_MIN_WIDTH = 1181;
// Hides a side column while spans are stacked
export const zHiddenWhenStacked = 'max-[1180px]:hidden';

export function ZGrid({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-motion-grid=''
      className={cn('grid grid-cols-12 gap-5 max-[700px]:gap-3', className)}
      {...props}
    />
  );
}

// Column span on wide screens; full width below 1180px
export function zSpan(span: ZSpan = 12): string {
  return cn('col-span-12', spanClass[span]);
}

/* ---------- Card ---------- */

export interface ZCardProps extends React.HTMLAttributes<HTMLElement> {
  tint?: boolean;
  span?: ZSpan;
}

export function ZCard({ tint, span, className, ...props }: ZCardProps) {
  return (
    <section
      className={cn(
        'bg-z-surface border-z-card-line shadow-z-elev flex min-w-0 flex-col rounded-[20px] border',
        tint &&
          'border-z-primary-line [background:linear-gradient(var(--z-primary-softer),var(--z-primary-softer)),var(--z-surface)]',
        span && zSpan(span),
        className
      )}
      {...props}
    />
  );
}

export interface ZCardHeaderProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title: React.ReactNode;
  action?: React.ReactNode;
}

export function ZCardHeader({ title, action, className, children, ...props }: ZCardHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 px-6 pt-5 max-[700px]:px-4 max-[700px]:pt-4',
        className
      )}
      {...props}
    >
      <h2 className='m-0 text-[15px] font-semibold'>{title}</h2>
      {action}
      {children}
    </div>
  );
}

export function ZCardBody({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-1 flex-col px-6 pt-4 pb-6 max-[700px]:px-4 max-[700px]:pb-4',
        className
      )}
      {...props}
    />
  );
}

/* ---------- Stat strip ---------- */

// One card of figures: a single row on wide screens, a compact grid with hairlines on phones
export const zStatStrip = {
  grid: 'grid max-[700px]:gap-px max-[700px]:overflow-hidden max-[700px]:rounded-[19px] max-[700px]:bg-z-line-soft',
  cell: 'border-z-line-soft border-l px-6 first:border-l-0 max-[700px]:border-l-0 max-[700px]:bg-z-surface max-[700px]:px-3 max-[700px]:py-2.5',
  value: 'max-[700px]:text-[20px]'
} as const;

/* ---------- Text helpers ---------- */

export const zText = {
  eyebrow: 'text-[13px] font-medium text-z-muted',
  big: 'num text-[44px] leading-[1.1] font-bold tracking-[-0.03em]',
  mid: 'num text-[26px] leading-[1.2] font-bold tracking-[-0.02em]',
  unit: 'text-[15px] font-medium tracking-normal text-z-muted',
  mono: 'font-mono text-[12.5px]',
  label: 'mb-2 block text-[13px] font-semibold',
  link: 'text-z-primary-text hover:text-z-fg'
} as const;
