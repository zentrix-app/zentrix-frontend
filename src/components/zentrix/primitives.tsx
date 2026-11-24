import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';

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

/* ---------- Pill ---------- */

export type ZTone = 'up' | 'down' | 'warn' | 'info' | 'neu' | 'pri';

const pillTone: Record<ZTone, string> = {
  up: 'bg-z-up-soft text-z-up-text',
  down: 'bg-z-down-soft text-z-down-text',
  warn: 'bg-z-warn-soft text-z-warn-text',
  info: 'bg-z-info-soft text-z-info-text',
  neu: 'bg-z-neutral-soft text-z-text2',
  pri: 'bg-z-primary-soft text-z-primary-text'
};

export interface ZPillProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: ZTone;
  dot?: boolean;
}

export function ZPill({ tone = 'neu', dot, className, children, ...props }: ZPillProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold whitespace-nowrap',
        pillTone[tone],
        className
      )}
      {...props}
    >
      {dot && <ZDot />}
      {children}
    </span>
  );
}

export function ZDot({ className, ...props }: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      aria-hidden='true'
      className={cn('inline-block size-1.5 shrink-0 rounded-full bg-current', className)}
      {...props}
    />
  );
}

/* ---------- Count badge ---------- */

// One style for every unread/pending count (sidebar, card headers)
export const zCountBadge =
  'bg-z-badge inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white';

/* ---------- Button ---------- */

export const zButtonVariants = cva(
  'inline-flex cursor-pointer items-center justify-center gap-2 border font-semibold whitespace-nowrap transition-[color,background-color,border-color,opacity,transform] duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-z-primary disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-z-line2 bg-z-surface text-z-fg hover:bg-z-hover hover:text-z-fg',
        primary:
          'border-transparent bg-z-primary text-z-on-primary hover:text-z-on-primary hover:opacity-90',
        // Secondary action: neutral at rest so green stays reserved for CTAs and data
        soft: 'border-z-line2 bg-z-surface2 text-z-fg hover:border-z-primary-line hover:text-z-primary-text'
      },
      size: {
        sm: 'h-8 rounded-[10px] px-3 text-[13px]',
        md: 'h-10 rounded-xl px-4 text-sm',
        lg: 'h-12 rounded-[14px] px-4 text-[15px]'
      }
    },
    defaultVariants: { variant: 'default', size: 'md' }
  }
);

export interface ZButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof zButtonVariants> {
  asChild?: boolean;
}

export function ZButton({ variant, size, asChild, className, type, ...props }: ZButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      type={asChild ? undefined : (type ?? 'button')}
      className={cn(zButtonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

/* ---------- Icon button (topbar) ---------- */

export function ZIconButton({
  className,
  type,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type ?? 'button'}
      className={cn(
        'border-z-line bg-z-surface text-z-text2 hover:bg-z-hover hover:text-z-fg relative inline-flex size-10 cursor-pointer items-center justify-center rounded-xl border',
        className
      )}
      {...props}
    />
  );
}

/* ---------- Segmented control ---------- */

// Client component with an animated indicator; re-exported for existing imports
export { ZSegmented, type ZSegmentOption, type ZSegmentedProps } from './segmented';

/* ---------- Avatar (initials) ---------- */

export type ZAvatarTone = 1 | 2 | 3 | 4 | 5;

const avatarTone: Record<ZAvatarTone, string> = {
  1: 'bg-z-av1-bg text-z-av1',
  2: 'bg-z-av2-bg text-z-av2',
  3: 'bg-z-av3-bg text-z-av3',
  4: 'bg-z-av4-bg text-z-av4',
  5: 'bg-z-av5-bg text-z-av5'
};

export interface ZAvatarProps extends React.HTMLAttributes<HTMLSpanElement> {
  initials: string;
  tone?: ZAvatarTone;
  size?: 'sm' | 'md';
}

export function ZAvatar({ initials, tone = 1, size = 'md', className, ...props }: ZAvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold',
        size === 'sm' ? 'size-7 text-[11px]' : 'size-9 text-xs',
        avatarTone[tone],
        className
      )}
      {...props}
    >
      {initials}
    </span>
  );
}

/* ---------- Icon tile ---------- */

const icoTone: Record<ZTone, string> = {
  up: 'bg-z-up-soft text-z-up',
  down: 'bg-z-down-soft text-z-down',
  warn: 'bg-z-warn-soft text-z-warn',
  info: 'bg-z-info-soft text-z-info',
  neu: 'bg-z-neutral-soft text-z-text2',
  pri: 'bg-z-primary-soft text-z-primary'
};

export interface ZIconTileProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: ZTone;
  size?: 'sm' | 'md';
}

export function ZIconTile({ tone = 'neu', size = 'md', className, ...props }: ZIconTileProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center',
        size === 'sm' ? 'size-8 rounded-[10px]' : 'size-9 rounded-xl',
        icoTone[tone],
        className
      )}
      {...props}
    />
  );
}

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
        'border-z-line text-z-muted border-b px-3 py-2.5 text-[12px] font-medium whitespace-nowrap first:pl-6 last:pr-6',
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
        'border-z-line-soft border-b px-3 py-3.5 align-middle whitespace-nowrap first:pl-6 last:pr-6',
        align === 'right' && 'num text-right',
        className
      )}
      {...props}
    />
  );
}

/* ---------- Form field ---------- */

export const zFieldClass =
  'h-11 w-full rounded-xl border border-z-line2 bg-z-sunken px-3.5 text-[15px] text-z-fg placeholder:text-z-ph focus-visible:outline-2 focus-visible:outline-z-primary';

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
