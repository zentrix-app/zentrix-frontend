'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { usePop } from '@/components/zentrix/motion';
import { zCountBadge } from '@/components/zentrix/primitives';
import { navGroups, type NavItem } from '@/config/nav-config';
import { useNotificationStore } from '@/features/notifications/store';
import { useNotificationsQuery } from '@/features/notifications/queries';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import { cn } from '@/lib/utils';
import type { PersonaTier, ViewPersona } from '@/lib/view-persona';

const NAV_LINK_CLASS =
  'flex h-10 items-center gap-3 rounded-xl px-3 font-medium text-z-text2 hover:bg-z-hover hover:text-z-fg';
const NAV_ACTIVE_CLASS =
  'bg-z-primary-soft font-semibold text-z-primary-text hover:bg-z-primary-soft hover:text-z-primary-text';
const MAX_BADGE_COUNT = 9;

function isActivePath(pathname: string, url: string): boolean {
  return pathname === url || pathname.startsWith(`${url}/`);
}

export interface SidebarNavProps {
  tier: PersonaTier;
  persona: ViewPersona;
}

export function SidebarNav({ tier, persona }: SidebarNavProps) {
  const pathname = usePathname();
  const t = useTranslations('portal');
  const allGroups = useFilteredNavGroups(navGroups);

  const unreadCount = useNotificationStore(
    (s) => s.notifications.filter((n) => n.status === 'unread').length
  );
  useNotificationsQuery();
  const seedPersona = useNotificationStore((s) => s.seedPersona);
  const badgeRef = usePop<HTMLSpanElement>(unreadCount);
  React.useEffect(() => {
    seedPersona(persona);
  }, [persona, seedPersona]);

  const groups = allGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => !item.tiers || item.tiers.includes(tier))
    }))
    .filter((group) => group.items.length > 0);

  const label = (key?: string, fallback = ''): string =>
    key ? t(key as Parameters<typeof t>[0]) : fallback;

  const renderItem = (item?: NavItem) => {
    if (!item) return null;
    const Icon = item.icon && Icons[item.icon] ? Icons[item.icon] : Icons.zOverview;
    const tierKey = (item.titleKeyByTier as Record<string, string | undefined> | undefined)?.[tier];
    const title = label(tierKey ?? item.titleKey, item.title);
    const active = isActivePath(pathname, item.url);

    return (
      <Link
        key={item.title}
        href={item.url}
        aria-current={active ? 'page' : undefined}
        className={cn(NAV_LINK_CLASS, active && NAV_ACTIVE_CLASS)}
      >
        <Icon size={18} />
        <span>{title}</span>
        {item.kind === 'notifications' && unreadCount > 0 && (
          <span ref={badgeRef} className={cn(zCountBadge, 'ml-auto')}>
            {unreadCount > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <>
      {groups.map((group) => {
        const groupLabel = label(group.labelKey, group.label);
        return (
          <nav
            key={group.label}
            aria-label={groupLabel}
            className={cn('flex flex-col gap-0.5', group.hideOnMobile && 'max-[900px]:hidden')}
          >
            <div className='text-z-muted px-3 pb-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase'>
              {groupLabel}
            </div>
            {group.items.map(renderItem)}
          </nav>
        );
      })}
    </>
  );
}
