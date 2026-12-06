'use client';

import { useTranslations } from 'next-intl';

import { Logo } from '@/components/layout/logo';
import { SidebarNav } from '@/components/layout/sidebar/sidebar-nav';
import { SidebarReferralCard } from '@/components/layout/sidebar/sidebar-referral-card';
import { SidebarUserMenu } from '@/components/layout/sidebar/sidebar-user-menu';
import { useShellReferral } from '@/components/layout/sidebar/shell-referral';
import { getDefaultDashboardRoute } from '@/config/routes';
import { useAppAuth } from '@/lib/auth';
import {
  parsePersonaTier,
  tierOfPersona,
  type PersonaTier,
  type ViewPersona
} from '@/lib/view-persona';

import type { AuthUser } from '@/lib/auth/types';

export type { ShellReferral } from '@/components/layout/sidebar/shell-referral';

const FALLBACK_INITIALS = 'ZX';
const INITIALS_LENGTH = 2;

function getInitials(name?: string): string {
  if (!name) return FALLBACK_INITIALS;
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, INITIALS_LENGTH).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export interface AppSidebarProps {
  persona: ViewPersona;
  initialUser?: AuthUser | null;
}

export default function AppSidebar({ persona, initialUser }: AppSidebarProps) {
  const t = useTranslations('portal');
  const { user: authUser, signOut } = useAppAuth();
  const user = authUser || initialUser;

  const tier: PersonaTier = parsePersonaTier(user?.tier) ?? tierOfPersona(persona);
  const name = user?.name || user?.email?.split('@')[0] || 'User';
  const email = user?.email || '';
  const referral = useShellReferral(user ?? null);

  return (
    <aside
      aria-label={t('sidebarLabel')}
      className='border-z-line-soft bg-z-side flex shrink-0 grow-0 basis-[252px] flex-col gap-4 border-r px-4 py-5 max-[900px]:basis-full max-[900px]:border-r-0 max-[900px]:border-b min-[901px]:sticky min-[901px]:top-0 min-[901px]:h-screen min-[901px]:overflow-y-auto'
    >
      <div className='flex items-center justify-between gap-2 px-1.5'>
        <Logo href={getDefaultDashboardRoute(tier)} />
        <SidebarUserMenu
          compact
          name={name}
          email={email}
          initials={getInitials(name)}
          tier={tier}
          onSignOut={() => signOut()}
        />
      </div>

      <SidebarNav tier={tier} />

      <span className='flex-1' />

      <SidebarReferralCard referral={referral} />

      <SidebarUserMenu
        name={name}
        email={email}
        initials={getInitials(name)}
        tier={tier}
        onSignOut={() => signOut()}
      />
    </aside>
  );
}
