import * as React from 'react';

import { cn } from '@/lib/utils';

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
