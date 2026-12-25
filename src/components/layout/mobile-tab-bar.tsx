'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { useShellNav } from '@/components/layout/use-shell-nav';
import { useShellUser, type ShellUserProps } from '@/components/layout/use-shell-user';
import { cn } from '@/lib/utils';

export function MobileTabBar(props: ShellUserProps) {
  const t = useTranslations('portal');
  const { tier } = useShellUser(props);
  const items = useShellNav(tier)
    .filter((group) => !group.hideOnMobile)
    .flatMap((group) => group.items);

  return (
    <nav
      aria-label={t('sidebarLabel')}
      className='border-z-line bg-z-side fixed inset-x-0 bottom-0 z-30 flex border-t pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] min-[901px]:hidden'
    >
      {items.map(({ url, title, shortTitle, Icon, active }) => (
        <Link
          key={url}
          href={url}
          aria-label={title}
          aria-current={active ? 'page' : undefined}
          className={cn(
            'text-z-muted focus-visible:outline-z-primary flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium focus-visible:outline-2 focus-visible:-outline-offset-2',
            active && 'text-z-primary-text font-semibold'
          )}
        >
          <Icon size={20} />
          <span className='max-w-full truncate px-1'>{shortTitle}</span>
        </Link>
      ))}
    </nav>
  );
}
