'use client';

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
  onSignOut: () => void;
}

export function SidebarUserMenu({ name, email, initials, tier, onSignOut }: SidebarUserMenuProps) {
  const t = useTranslations('portal');

  return (
    <div className='border-z-line-soft border-t pt-2 max-[900px]:hidden'>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            className='hover:bg-z-hover/60 flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-z-primary'
          >
            <ZAvatar initials={initials} tone={1} size='sm' />
            <div className='min-w-0 flex-1 leading-[1.3]'>
              <div className='flex items-center justify-between gap-1.5'>
                <span className='truncate text-[13px] font-semibold text-z-fg'>{name}</span>
                <span
                  data-slot='user-role-badge'
                  className='border-z-primary-line bg-z-primary-soft text-z-primary-text inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider'
                >
                  {tier}
                </span>
              </div>
              <div className='text-z-muted truncate text-[11px]'>{email}</div>
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='top' align='start' className='w-56'>
          <div className='border-b border-border px-2 py-1.5'>
            <div className='flex items-center justify-between gap-2'>
              <p className='truncate text-xs font-semibold text-foreground'>{name}</p>
              <span className='border-z-primary-line bg-z-primary-soft text-z-primary-text inline-flex shrink-0 items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold'>
                {tier}
              </span>
            </div>
            <p className='truncate text-xs text-muted-foreground'>{email}</p>
          </div>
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
