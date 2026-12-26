import * as React from 'react';

import { cn } from '@/lib/utils';

/* ---------- Progress bar ---------- */

export interface ZBarProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  color?: string;
}

export function ZBar({ value, color, className, ...props }: ZBarProps) {
  return (
    <div className={cn('bg-z-surface2 h-1.5 overflow-hidden rounded-full', className)} {...props}>
      <span
        data-motion-bar=''
        suppressHydrationWarning
        className='bg-z-primary block h-full rounded-full'
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }}
      />
    </div>
  );
}

/* ---------- Key/value row ---------- */

export interface ZKvProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> {
  label: React.ReactNode;
  value: React.ReactNode;
}

export function ZKv({ label, value, className, ...props }: ZKvProps) {
  return (
    <div
      className={cn(
        'border-z-line-soft flex items-baseline justify-between gap-3 border-t py-2.5 first:border-t-0',
        className
      )}
      {...props}
    >
      <span className='text-z-muted'>{label}</span>
      <span className='num'>{value}</span>
    </div>
  );
}

/* ---------- Table ---------- */

export interface ZTableProps extends React.TableHTMLAttributes<HTMLTableElement> {
  wrapperClassName?: string;
}

export function ZTable({ className, wrapperClassName, ...props }: ZTableProps) {
  return (
    <div className={cn('overflow-x-auto', wrapperClassName)}>
      <table
        className={cn(
          'w-full border-collapse [&_tbody_tr:hover_td]:bg-z-hover [&_tbody_tr:last-child_td]:border-b-0',
          className
        )}
        {...props}
      />
    </div>
  );
}

export interface ZCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'right';
}

export function ZTh({ align = 'left', className, ...props }: ZCellProps) {
  return (
    <th
      className={cn(
        'border-z-line text-z-muted border-b px-3 py-2.5 text-[12px] font-medium whitespace-nowrap first:pl-6 last:pr-6 max-[700px]:first:pl-4 max-[700px]:last:pr-4',
        align === 'right' ? 'text-right' : 'text-left',
        className
      )}
      {...(props as React.ThHTMLAttributes<HTMLTableCellElement>)}
    />
  );
}

export function ZTd({ align = 'left', className, ...props }: ZCellProps) {
  return (
    <td
      className={cn(
        'border-z-line-soft border-b px-3 py-3.5 align-middle whitespace-nowrap first:pl-6 last:pr-6 max-[700px]:first:pl-4 max-[700px]:last:pr-4',
        align === 'right' && 'num text-right',
        className
      )}
      {...props}
    />
  );
}

/* ---------- Form field ---------- */

// 16px on touch devices: iOS Safari zooms the page when a smaller field gains focus
export const zFieldClass =
  'h-11 pointer-coarse:min-h-11 w-full rounded-xl border border-z-line2 bg-z-sunken px-3.5 text-[15px] pointer-coarse:text-[16px] text-z-fg placeholder:text-z-ph focus-visible:outline-2 focus-visible:outline-z-primary';

/* ---------- Note box ---------- */

export function ZNote({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'border-z-line-soft bg-z-sunken flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[12px]',
        className
      )}
      {...props}
    />
  );
}
