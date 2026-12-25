'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZAvatar } from '@/components/zentrix/primitives';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { ROUTES } from '@/config/routes';

export interface SidebarUserMenuProps {
  name: string;
  email: string;
  initials: string;
  tier: string;
  compact?: boolean;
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
              aria-label={name}
              className='hover:bg-z-hover/60 focus-visible:ring-z-primary flex cursor-pointer items-center gap-2 rounded-xl px-1.5 py-1 transition-colors focus-visible:ring-2 focus-visible:outline-none'
            >
              <ZAvatar initials={initials} tone={1} size='sm' />
              <span data-slot='user-role-badge' className={ROLE_BADGE_CLASS}>
                {tier}
              </span>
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
          className='w-56'
        >
          <div className='border-b border-border px-2 py-1.5'>
            <div className='flex items-center justify-between gap-2'>
              <p className='truncate text-xs font-semibold text-foreground'>{name}</p>
              <span className='border-z-primary-line bg-z-primary-soft text-z-primary-text inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold'>
                {tier}
              </span>
            </div>
            <p className='truncate text-xs text-muted-foreground'>{email}</p>
          </div>
          {/* The sidebar hides these links on phones */}
          <DropdownMenuItem asChild className='cursor-pointer min-[901px]:hidden'>
            <Link href={ROUTES.DASHBOARD.KYC}>
              <Icons.userCheck className='mr-2 size-4' />
              <span>{t('nav.kyc')}</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild className='cursor-pointer min-[901px]:hidden'>
            <Link href={ROUTES.DASHBOARD.SUPPORT}>
              <Icons.help className='mr-2 size-4' />
              <span>{t('nav.support')}</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={onSignOut}
            className='cursor-pointer text-destructive focus:text-destructive'
          >
            <Icons.logout className='mr-2 size-4' />
            <span>{t('logout')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
