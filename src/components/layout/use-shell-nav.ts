'use client';

import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { navGroups, type NavItem } from '@/config/nav-config';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import type { PersonaTier } from '@/lib/view-persona';

function isActivePath(pathname: string, url: string): boolean {
  return pathname === url || pathname.startsWith(`${url}/`);
}

/** Navigation visible to a tier, with labels, icons and active state resolved. */
export function useShellNav(tier: PersonaTier) {
  const pathname = usePathname();
  const t = useTranslations('portal');
  const groups = useFilteredNavGroups(navGroups);

  const label = (key: string | undefined, fallback: string): string =>
    key ? t(key as Parameters<typeof t>[0]) : fallback;

  const resolveItem = (item: NavItem) => {
    const tierKey = (item.titleKeyByTier as Record<string, string | undefined> | undefined)?.[tier];
    const title = label(tierKey ?? item.titleKey, item.title);
    return {
      url: item.url,
      kind: item.kind,
      title,
      shortTitle: label(item.shortTitleKey, title),
      Icon: (item.icon && Icons[item.icon]) || Icons.zOverview,
      active: isActivePath(pathname, item.url)
    };
  };

  return groups
    .map((group) => ({
      id: group.label,
      label: label(group.labelKey, group.label),
      hideOnMobile: group.hideOnMobile,
      items: group.items.filter((item) => !item.tiers || item.tiers.includes(tier)).map(resolveItem)
    }))
    .filter((group) => group.items.length > 0);
}
