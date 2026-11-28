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

export function ZGrid({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div data-motion-grid='' className={cn('grid grid-cols-12 gap-5', className)} {...props} />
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
      className={cn('flex flex-wrap items-center justify-between gap-3 px-6 pt-5', className)}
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
    <div className={cn('flex min-w-0 flex-1 flex-col px-6 pt-4 pb-6', className)} {...props} />
  );
}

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
