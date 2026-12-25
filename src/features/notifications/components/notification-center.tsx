'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ROUTES } from '@/config/routes';
import { CENTER_MAX_VISIBLE } from '../constants';
import { useNotificationStore } from '../store';
import { useNotificationsQuery } from '../queries';
import { NotificationRow } from './notification-row';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

export interface NotificationCenterProps {
  // Custom trigger; receives the unread count
  renderTrigger?: (count: number) => React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  align?: 'start' | 'center' | 'end';
}

export function NotificationCenter({
  renderTrigger,
  side = 'bottom',
  align = 'end'
}: NotificationCenterProps = {}) {
  const t = useTranslations('notifications');
  useNotificationsQuery();
  const { notifications, markAsRead, markAllAsRead, unreadCount } = useNotificationStore();
  const [open, setOpen] = React.useState(false);
  const count = unreadCount();
  const visibleNotifications = notifications.slice(0, CENTER_MAX_VISIBLE);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {renderTrigger ? (
          renderTrigger(count)
        ) : (
          <button
            type='button'
            aria-label={t('triggerAria', { count })}
            className='border-z-line bg-z-surface text-z-text2 hover:bg-z-hover hover:text-z-fg relative inline-flex size-10 shrink-0 cursor-pointer max-[900px]:size-11 items-center justify-center rounded-xl border'
          >
            <Icons.zBell size={18} />
            {count > 0 && (
              <span className='bg-z-badge absolute top-[9px] right-[10px] size-2 rounded-full shadow-[0_0_0_2px_var(--z-surface)]' />
            )}
          </button>
        )}
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        className='border-z-line2 bg-z-surface shadow-z-pop w-[calc(100vw-2rem)] overflow-hidden rounded-2xl p-0 sm:w-[400px]'
        sideOffset={8}
      >
        <div className='border-z-line flex items-center gap-2 border-b px-4 py-3'>
          <h2 className='m-0 text-[15px] font-semibold'>{t('title')}</h2>
          {count > 0 && (
            <span className='text-z-primary-text text-[12px] font-semibold'>
              {count} {t('new')}
            </span>
          )}
          <span className='flex-1' />
          {count > 0 && (
            <button
              type='button'
              onClick={markAllAsRead}
              className={cn(
                TOUCH_TARGET,
                'text-z-muted hover:bg-z-hover hover:text-z-fg h-8 cursor-pointer rounded-lg px-2 text-[13px]'
              )}
            >
              {t('markAllAsRead')}
            </button>
          )}
        </div>
        <div className='flex max-h-[400px] flex-col gap-1 overflow-y-auto p-2'>
          {notifications.length === 0 ? (
            <div className='text-z-muted flex flex-col items-center gap-2 py-12 text-[13px]'>
              <Icons.zBell size={28} className='opacity-50' />
              {t('empty')}
            </div>
          ) : (
            visibleNotifications.map((n) => (
              <NotificationRow
                key={n.id}
                notification={n}
                dense
                onOpen={(id) => {
                  markAsRead(id);
                  setOpen(false);
                }}
              />
            ))
          )}
        </div>
        <div className='border-z-line border-t p-2'>
          <Link
            href={ROUTES.DASHBOARD.NOTIFICATIONS}
            onClick={() => setOpen(false)}
            className='text-z-primary-text hover:bg-z-hover hover:text-z-primary-text flex h-10 pointer-coarse:h-11 items-center justify-center rounded-[10px] text-[13px] font-semibold'
          >
            {t('viewAll')}
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
