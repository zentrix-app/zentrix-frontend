'use client';

import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZAvatar } from '@/components/zentrix/primitives';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';

export interface SidebarUserMenuProps {
  name: string;
  email: string;
  initials: string;
  tier: string;
  compact?: boolean;
  // Extra menu items above sign out
  children?: ReactNode;
  onSignOut: () => void;
}

const ROLE_BADGE_CLASS =
  'border-z-primary-line bg-z-primary-soft text-z-primary-text inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider';

export function SidebarUserMenu({
  name,
  email,
  initials,
  tier,
  compact = false,
  children,
  onSignOut
}: SidebarUserMenuProps) {
  const t = useTranslations('portal');

  return (
    <div
      className={
        compact ? 'min-[901px]:hidden' : 'border-z-line-soft border-t pt-2 max-[900px]:hidden'
      }
    >
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {compact ? (
            <button
              type='button'
              aria-label={`${name}, ${tier}`}
              className='hover:bg-z-hover/60 focus-visible:ring-z-primary flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl transition-colors focus-visible:ring-2 focus-visible:outline-none'
            >
              <ZAvatar initials={initials} tone={1} size='sm' />
            </button>
          ) : (
            <button
              type='button'
              className='hover:bg-z-hover/60 focus-visible:ring-z-primary flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-2 text-left transition-colors focus-visible:ring-2 focus-visible:outline-none'
            >
              <ZAvatar initials={initials} tone={1} size='sm' />
              <div className='min-w-0 flex-1 leading-[1.3]'>
                <div className='flex items-center justify-between gap-1.5'>
                  <span className='text-z-fg truncate text-[13px] font-semibold'>{name}</span>
                  <span data-slot='user-role-badge' className={ROLE_BADGE_CLASS}>
                    {tier}
                  </span>
                </div>
                <div className='text-z-muted truncate text-[11px]'>{email}</div>
              </div>
            </button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={compact ? 'bottom' : 'top'}
          align={compact ? 'end' : 'start'}
          className={compact ? 'w-64' : 'w-56'}
        >
          {/* The full trigger already shows the identity; the compact one is only an avatar */}
          {compact && (
            <div className='border-b border-border px-2 py-1.5'>
              <div className='flex items-center justify-between gap-2'>
                <p className='truncate text-xs font-semibold text-foreground'>{name}</p>
                <span className='border-z-primary-line bg-z-primary-soft text-z-primary-text inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold'>
                  {tier}
                </span>
              </div>
              <p className='truncate text-xs text-muted-foreground'>{email}</p>
            </div>
          )}
          {children}
          <DropdownMenuItem
            onClick={onSignOut}
            className='cursor-pointer gap-2.5 text-destructive focus:text-destructive max-[900px]:min-h-11'
          >
            <Icons.logout className='size-4' />
            <span>{t('logout')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
