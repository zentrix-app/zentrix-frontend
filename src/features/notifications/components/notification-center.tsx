'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { Dialog, DialogContent, DialogPlacement, DialogTrigger } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useIsMobile } from '@/hooks/use-mobile';
import { useNotificationStore } from '../store';
import { useNotificationsQuery } from '../queries';
import { NotificationPanel } from './notification-panel';

export function NotificationCenter() {
  const t = useTranslations('notifications');
  useNotificationsQuery();
  const count = useNotificationStore((state) => state.unreadCount());
  const isMobile = useIsMobile();
  const [open, setOpen] = React.useState(false);

  const trigger = (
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
  );

  if (isMobile) {
    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          placement={DialogPlacement.RIGHT}
          aria-describedby={undefined}
          className='bg-z-surface border-l-0'
        >
          <NotificationPanel fullScreen onClose={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align='end'
        className='border-z-line2 bg-z-surface shadow-z-pop w-[400px] overflow-hidden rounded-2xl p-0'
        sideOffset={8}
      >
        <NotificationPanel onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}
