'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { DialogTitle } from '@/components/ui/dialog';
import { ROUTES } from '@/config/routes';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import { CENTER_MAX_VISIBLE } from '../constants';
import { useMarkAllAsReadMutation } from '../queries';
import { useNotificationStore } from '../store';
import { NotificationRow } from './notification-row';

interface NotificationPanelProps {
  // Fills the dialog on phones; otherwise sized for the popover
  fullScreen?: boolean;
  onClose: () => void;
}

export function NotificationPanel({ fullScreen = false, onClose }: NotificationPanelProps) {
  const t = useTranslations('notifications');
  const tCenter = useTranslations('notificationsCenter');
  const { notifications, markAsRead, unreadCount } = useNotificationStore();
  const markAll = useMarkAllAsReadMutation();
  const count = unreadCount();
  const visible = fullScreen ? notifications : notifications.slice(0, CENTER_MAX_VISIBLE);
  const heading = (
    <h2 className='m-0 shrink-0 text-[15px] leading-normal font-semibold'>{t('title')}</h2>
  );

  // Success needs no toast: the counter and this button disappear
  async function handleMarkAll(): Promise<void> {
    if (!(await markAll.mutateAsync())) toast.error(tCenter('markAllFailed'));
  }

  return (
    <>
      <div
        className={cn(
          'border-z-line flex shrink-0 items-center gap-2 border-b px-4',
          // Right padding clears the dialog's close button
          fullScreen ? 'h-12 pr-14' : 'py-3'
        )}
      >
        {fullScreen ? <DialogTitle asChild>{heading}</DialogTitle> : heading}
        {count > 0 && (
          <span className='text-z-primary-text text-[12px] font-semibold whitespace-nowrap'>
            {count} {t('new')}
          </span>
        )}
        <span className='flex-1' />
        {count > 0 && (
          <button
            type='button'
            onClick={() => void handleMarkAll()}
            disabled={markAll.isPending}
            className={cn(
              TOUCH_TARGET,
              'text-z-muted hover:bg-z-hover hover:text-z-fg h-8 min-w-0 cursor-pointer truncate rounded-lg px-2 text-[13px]'
            )}
          >
            {t('markAllAsRead')}
          </button>
        )}
      </div>
      <div
        className={cn(
          'flex flex-col gap-1 overflow-y-auto p-2',
          fullScreen ? 'min-h-0 flex-1 overscroll-contain' : 'max-h-[400px]'
        )}
      >
        {notifications.length === 0 ? (
          <div
            className={cn(
              'text-z-muted flex flex-col items-center gap-2 py-12 text-[13px]',
              fullScreen && 'my-auto'
            )}
          >
            <Icons.zBell size={28} className='opacity-50' />
            {t('empty')}
          </div>
        ) : (
          visible.map((n) => (
            <NotificationRow
              key={n.id}
              notification={n}
              dense={!fullScreen}
              onOpen={(id) => {
                markAsRead(id);
                onClose();
              }}
            />
          ))
        )}
      </div>
      <div className='border-z-line shrink-0 border-t p-2'>
        <Link
          href={ROUTES.DASHBOARD.NOTIFICATIONS}
          onClick={onClose}
          className='text-z-primary-text hover:bg-z-hover hover:text-z-primary-text flex h-10 pointer-coarse:h-11 items-center justify-center rounded-[10px] text-[13px] font-semibold'
        >
          {t('viewAll')}
        </Link>
      </div>
    </>
  );
}
