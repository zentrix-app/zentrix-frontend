'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Logo } from '@/components/layout/logo';
import { usePop } from '@/components/zentrix/motion';
import { ZAvatar, ZButton } from '@/components/zentrix/primitives';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { navGroups, type NavItem } from '@/config/nav-config';
import { ROUTES } from '@/config/routes';
import { useNotificationStore } from '@/features/notifications/store';
import { useFilteredNavGroups } from '@/hooks/use-nav';
import { useAppAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { type PersonaTier, type ViewPersona } from '@/lib/view-persona';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { SHELL_PERSONAS, type ShellReferral } from './portal-shell-mock';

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
}

export default function AppSidebar({ persona }: AppSidebarProps) {
  const pathname = usePathname();
  const t = useTranslations('portal');
  const tenant = useCurrentTenant();
  const { user, signOut } = useAppAuth();
  const allGroups = useFilteredNavGroups(navGroups);

  const me = SHELL_PERSONAS[persona];
  const tier = (user?.tier as PersonaTier) || me.tier;
  const name = user?.name || me.name;
  const email = user?.email || me.email;
  const initials = user?.name ? getInitials(user.name) : me.initials;

  const referral: ShellReferral = React.useMemo(() => {
    if (user) {
      if (user.tier === 'F0') {
        return { kind: 'own', code: user.referralCode || 'MINH888', audience: 'f1' };
      }
      if (user.tier === 'F1') {
        return { kind: 'own', code: user.referralCode || 'LAN2025', audience: 'f2' };
      }
      if (user.referralCode && user.referralStatus === 'linked') {
        return {
          kind: 'linked',
          code: user.referralCode,
          since: user.createdAt?.slice(0, 10) || 'Active'
        };
      }
      return { kind: 'unlinked' };
    }
    return me.referral;
  }, [user, me.referral]);

  const unreadCount = useNotificationStore(
    (s) => s.notifications.filter((n) => n.status === 'unread').length
  );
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

  const renderItem = (item: NavItem) => {
    const Icon = item.icon ? Icons[item.icon] : Icons.zOverview;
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
          <span
            ref={badgeRef}
            className='bg-z-badge ml-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold text-white'
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Link>
    );
  };

  return (
    <aside
      aria-label={t('sidebarLabel')}
      className='border-z-line-soft bg-z-side flex shrink-0 grow-0 basis-[252px] flex-col gap-[22px] border-r px-4 py-5 max-[900px]:basis-full max-[900px]:border-r-0 max-[900px]:border-b min-[901px]:sticky min-[901px]:top-0 min-[901px]:h-screen min-[901px]:overflow-y-auto'
    >
      <div className='flex items-center px-1.5'>
        <Logo href={ROUTES.DASHBOARD.OVERVIEW} />
      </div>

      <div className='border-z-line bg-z-sunken text-z-fg flex w-full items-center gap-2.5 rounded-[14px] border px-3 py-2.5 text-left text-[13px]'>
        <span className='bg-z-exchange text-z-on-exchange inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-[13px] font-extrabold'>
          {tenant.exchange.name.charAt(0).toLowerCase()}
        </span>
        <span className='min-w-0 flex-1'>
          <span className='block font-semibold'>{tenant.exchange.name}</span>
          <span className='text-z-muted text-[11px] font-medium'>
            Role: <span className='text-z-primary-text font-bold'>{tier}</span>
          </span>
        </span>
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
        <div className='border-z-primary-line bg-z-primary-softer rounded-2xl border border-dashed p-3.5 max-[900px]:hidden'>
          <div className='text-z-muted text-[11px] font-semibold tracking-[0.04em] uppercase'>
            {t('referral.title')}
          </div>
          <div className='mt-1.5 flex items-center justify-between gap-2'>
            <span className='font-mono text-[16px] font-bold tracking-[0.04em]'>
              {referral.code}
            </span>
            <ZButton
              variant='soft'
              size='sm'
              aria-label={t('referral.copyAria')}
              onClick={copyReferral}
            >
              <Icons.zCopy size={14} /> {t('referral.copy')}
            </ZButton>
          </div>
          <div className='text-z-muted mt-1.5 text-[11px]'>
            {referral.audience === 'f1' ? t('referral.hintF1') : t('referral.hintF2')}
          </div>
        </div>
      )}

      {referral.kind === 'linked' && (
        <div className='border-z-line bg-z-sunken rounded-2xl border p-3.5 max-[900px]:hidden'>
          <div className='text-z-muted text-[11px] font-semibold tracking-[0.04em] uppercase'>
            {t('agent.linkedTitle')}
          </div>
          <div className='mt-1.5 flex items-center justify-between gap-2'>
            <span className='font-mono text-[16px] font-bold tracking-[0.04em]'>
              {referral.code}
            </span>
            <Icons.zShieldCheck size={16} className='text-z-up' />
          </div>
          <div className='text-z-muted mt-1.5 text-[11px]'>
            {t('agent.linkedSince', { since: referral.since })}
          </div>
        </div>
      )}

      {referral.kind === 'unlinked' && (
        <div className='border-z-warn bg-z-warn-soft rounded-2xl border border-dashed p-3.5 max-[900px]:hidden'>
          <div className='text-z-warn-text text-[11px] font-semibold tracking-[0.04em] uppercase'>
            {t('agent.unlinkedTitle')}
          </div>
          <div className='text-z-text2 mt-1.5 text-[11px]'>{t('agent.unlinkedHint')}</div>
          <ZButton asChild variant='soft' size='sm' className='mt-2.5 w-full'>
            <Link href={`${ROUTES.DASHBOARD.OVERVIEW}#link-agent`}>
              <Icons.zLink size={14} /> {t('agent.unlinkedCta')}
            </Link>
          </ZButton>
        </div>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            className='border-z-line-soft flex cursor-pointer items-center gap-2.5 border-t px-1.5 pt-2.5 text-left max-[900px]:hidden'
          >
            <ZAvatar initials={initials} tone={me.avatarTone} size='sm' />
            <div className='min-w-0 flex-1 leading-[1.3]'>
              <div className='truncate text-[13px] font-semibold'>{name}</div>
              <div className='text-z-muted truncate text-[11px]'>{email}</div>
            </div>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side='top' align='start' className='w-56'>
          <DropdownMenuItem onClick={() => signOut()} className='cursor-pointer'>
            <Icons.logout className='mr-2 size-4' />
            <span>{t('logout')}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </aside>
  );
}
