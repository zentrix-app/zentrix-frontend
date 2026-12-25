'use client';

import { useTranslations } from 'next-intl';

import { Logo } from '@/components/layout/logo';
import { SidebarNav } from '@/components/layout/sidebar/sidebar-nav';
import { SidebarReferralCard } from '@/components/layout/sidebar/sidebar-referral-card';
import { SidebarUserMenu } from '@/components/layout/sidebar/sidebar-user-menu';
import { useShellReferral } from '@/components/layout/sidebar/shell-referral';
import { useShellUser, type ShellUserProps } from '@/components/layout/use-shell-user';
import { getDefaultDashboardRoute } from '@/config/routes';

export type { ShellReferral } from '@/components/layout/sidebar/shell-referral';

// Desktop only; below 900px the header and MobileTabBar take over
export default function AppSidebar(props: ShellUserProps) {
  const t = useTranslations('portal');
  const { user, tier, name, email, initials, onSignOut } = useShellUser(props);
  const referral = useShellReferral(user);

  return (
    <aside
      aria-label={t('sidebarLabel')}
      className='border-z-line-soft bg-z-side sticky top-0 flex h-screen w-[252px] shrink-0 flex-col gap-4 overflow-y-auto border-r px-4 py-5 max-[900px]:hidden'
    >
      <div className='flex items-center px-1.5'>
        <Logo href={getDefaultDashboardRoute(tier)} />
      </div>

      <SidebarNav tier={tier} />

      <span className='flex-1' />

      <SidebarReferralCard referral={referral} />

      <SidebarUserMenu
        name={name}
        email={email}
        initials={initials}
        tier={tier}
        onSignOut={onSignOut}
      />
    </aside>
  );
}
