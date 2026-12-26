'use client';

import Link from 'next/link';

import { useShellNav } from '@/components/layout/use-shell-nav';
import { usePop } from '@/components/zentrix/motion';
import { zCountBadge } from '@/components/zentrix/primitives';
import { useNotificationStore } from '@/features/notifications/store';
import { useNotificationsQuery } from '@/features/notifications/queries';
import { cn } from '@/lib/utils';
import type { PersonaTier } from '@/lib/view-persona';
import { NotificationStatus } from '@/features/notifications/types';

const NAV_LINK_CLASS =
  'flex h-10 items-center gap-3 rounded-xl px-3 font-medium text-z-text2 hover:bg-z-hover hover:text-z-fg';
const NAV_ACTIVE_CLASS =
  'bg-z-primary-soft font-semibold text-z-primary-text hover:bg-z-primary-soft hover:text-z-primary-text';
const MAX_BADGE_COUNT = 9;

export interface SidebarNavProps {
  tier: PersonaTier;
}

export function SidebarNav({ tier }: SidebarNavProps) {
  const groups = useShellNav(tier);

  const unreadCount = useNotificationStore(
    (s) => s.notifications.filter((n) => n.status === NotificationStatus.UNREAD).length
  );
  useNotificationsQuery();
  const badgeRef = usePop<HTMLSpanElement>(unreadCount);

  return (
    <>
      {groups.map((group) => (
        <nav key={group.id} aria-label={group.label} className='flex flex-col gap-0.5'>
          <div className='text-z-muted px-3 pb-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase'>
            {group.label}
          </div>
          {group.items.map(({ url, kind, title, Icon, active }) => (
            <Link
              key={url}
              href={url}
              aria-current={active ? 'page' : undefined}
              className={cn(NAV_LINK_CLASS, active && NAV_ACTIVE_CLASS)}
            >
              <Icon size={18} />
              <span>{title}</span>
              {kind === 'notifications' && unreadCount > 0 && (
                <span ref={badgeRef} className={cn(zCountBadge, 'ml-auto')}>
                  {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
                </span>
              )}
            </Link>
          ))}
        </nav>
      ))}
    </>
  );
}
