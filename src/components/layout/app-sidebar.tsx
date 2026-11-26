'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Logo } from '@/components/layout/logo';
import { usePop } from '@/components/zentrix/motion';
import { ZAvatar, ZButton, zCountBadge } from '@/components/zentrix/primitives';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { navGroups, type NavItem } from '@/config/nav-config';
import { ROUTES } from '@/config/routes';
import { useNotificationStore } from '@/features/notifications/store';
import { useNotificationsQuery } from '@/features/notifications/queries';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import { useAppAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { tierOfPersona, type PersonaTier, type ViewPersona } from '@/lib/view-persona';

import type { AuthUser } from '@/lib/auth/types';

export type ShellReferral =
  | { kind: 'own'; code: string; audience: 'f1' | 'f2' }
  | { kind: 'linked'; code: string; since: string }
  | { kind: 'unlinked' };

const navLinkClass =
  'flex h-10 items-center gap-3 rounded-xl px-3 font-medium text-z-text2 hover:bg-z-hover hover:text-z-fg';
const navActiveClass =
  'bg-z-primary-soft font-semibold text-z-primary-text hover:bg-z-primary-soft hover:text-z-primary-text';

function isActivePath(pathname: string, url: string): boolean {
  return pathname === url || pathname.startsWith(`${url}/`);
}

function getInitials(name?: string): string {
  if (!name) return 'ZX';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface AppSidebarProps {
  persona: ViewPersona;
  initialUser?: AuthUser | null;
}

export default function AppSidebar({ persona, initialUser }: AppSidebarProps) {
  const pathname = usePathname();
  const t = useTranslations('portal');
  const { user: authUser, signOut } = useAppAuth();
  const user = authUser || initialUser;
  const allGroups = useFilteredNavGroups(navGroups);

  const tier: PersonaTier = (user?.tier as PersonaTier) || tierOfPersona(persona) || 'F0';
  const name = user?.name || user?.email?.split('@')[0] || 'User';
  const email = user?.email || 'user@zentrix.io';
  const initials = getInitials(name);

  const referral: ShellReferral = React.useMemo(() => {
    if (tier === 'F0') {
      return { kind: 'own', code: user?.referralCode || 'ZENTRIX', audience: 'f1' };
    }
    if (tier === 'F1') {
      return { kind: 'own', code: user?.referralCode || 'AGENT', audience: 'f2' };
    }
    const isLinked = user?.referralStatus === 'linked' || persona === 'f2';
    const code = user?.referralCode || initialUser?.referralCode;
    if (isLinked && code) {
      return {
        kind: 'linked',
        code,
        since: user?.createdAt?.slice(0, 10) || initialUser?.createdAt?.slice(0, 10) || 'Active'
      };
    }
    return { kind: 'unlinked' };
  }, [tier, user, initialUser, persona]);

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

  const copyReferral = async (): Promise<void> => {
    if (referral.kind !== 'own') return;
    try {
      await navigator.clipboard.writeText(referral.code);
      toast.success(t('referral.copied'));
    } catch {
      // Clipboard can be blocked; nothing else to do
    }
  };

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
        className={cn(navLinkClass, active && navActiveClass)}
      >
        <Icon size={18} />
        <span>{title}</span>
        {item.kind === 'notifications' && unreadCount > 0 && (
          <span ref={badgeRef} className={cn(zCountBadge, 'ml-auto')}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside
      aria-label={t('sidebarLabel')}
      className='border-z-line-soft bg-z-side flex shrink-0 grow-0 basis-[252px] flex-col gap-4 border-r px-4 py-5 max-[900px]:basis-full max-[900px]:border-r-0 max-[900px]:border-b min-[901px]:sticky min-[901px]:top-0 min-[901px]:h-screen min-[901px]:overflow-y-auto'
    >
      <div className='flex items-center px-1.5'>
        <Logo href={ROUTES.DASHBOARD.OVERVIEW} />
      </div>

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

      <span className='flex-1' />

      {referral.kind === 'own' && (
        <div className='border-z-primary-line bg-z-primary-softer rounded-xl border border-dashed p-2.5 max-[900px]:hidden'>
          <div className='flex items-center justify-between gap-2'>
            <div className='min-w-0'>
              <div className='text-z-muted text-[10px] font-semibold tracking-[0.04em] uppercase'>
                {t('referral.title')}
              </div>
              <div className='font-mono text-[14px] font-bold tracking-[0.04em] text-z-fg'>
                {referral.code}
              </div>
            </div>
            <ZButton
              variant='soft'
              size='sm'
              className='h-7 px-2.5 text-xs'
              aria-label={t('referral.copyAria')}
              onClick={copyReferral}
            >
              <Icons.zCopy size={13} /> {t('referral.copy')}
            </ZButton>
          </div>
          <div className='text-z-muted mt-1 truncate text-[10.5px]'>
            {referral.audience === 'f1' ? t('referral.hintF1') : t('referral.hintF2')}
          </div>
        </div>
      )}

      {referral.kind === 'linked' && (
        <div className='border-z-line bg-z-sunken rounded-xl border p-2.5 max-[900px]:hidden'>
          <div className='flex items-center justify-between gap-2'>
            <div className='min-w-0'>
              <div className='text-z-muted text-[10px] font-semibold tracking-[0.04em] uppercase'>
                {t('agent.linkedTitle')}
              </div>
              <div className='font-mono text-[14px] font-bold tracking-[0.04em] text-z-fg'>
                {referral.code}
              </div>
            </div>
            <Icons.zShieldCheck size={18} className='text-z-up shrink-0' />
          </div>
          <div className='text-z-muted mt-1 text-[10.5px]'>
            {t('agent.linkedSince', { since: referral.since })}
          </div>
        </div>
      )}

      {referral.kind === 'unlinked' && (
        <div className='border-z-warn bg-z-warn-soft rounded-xl border border-dashed p-2.5 max-[900px]:hidden'>
          <div className='flex items-center justify-between gap-2'>
            <div className='text-z-warn-text text-[10px] font-semibold tracking-[0.04em] uppercase'>
              {t('agent.unlinkedTitle')}
            </div>
          </div>
          <div className='text-z-text2 mt-1 text-[10.5px]'>{t('agent.unlinkedHint')}</div>
          <ZButton asChild variant='soft' size='sm' className='mt-2 h-7 w-full text-xs'>
            <Link href={`${ROUTES.DASHBOARD.OVERVIEW}#link-agent`}>
              <Icons.zLink size={13} /> {t('agent.unlinkedCta')}
            </Link>
          </ZButton>
        </div>
      )}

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
              onClick={() => signOut()}
              className='cursor-pointer text-destructive focus:text-destructive'
            >
              <Icons.logout className='mr-2 size-4' />
              <span>{t('logout')}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
