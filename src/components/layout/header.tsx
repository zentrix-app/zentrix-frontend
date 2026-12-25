'use client';

import { useKBar } from 'kbar';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { Logo } from '@/components/layout/logo';
import { MobileUserMenu } from '@/components/layout/mobile-user-menu';
import { useShellUser, type ShellUserProps } from '@/components/layout/use-shell-user';
import { PwaInstallButton } from '@/components/pwa/pwa-install-button';
import { ZIconButton } from '@/components/zentrix/primitives';
import { getDefaultDashboardRoute } from '@/config/routes';
import { NotificationCenter } from '@/features/notifications/components/notification-center';
import { ThemeToggle } from './theme-toggle';
import { LanguageSwitcher } from './language-switcher';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

export default function Header(props: ShellUserProps) {
  const t = useTranslations('portal');
  const { query } = useKBar();
  const { tier, name, email, initials, onSignOut } = useShellUser(props);

  return (
    <header className='border-z-line-soft flex min-h-[68px] items-center gap-3 border-b px-8 py-3 max-[900px]:sticky max-[900px]:top-0 max-[900px]:z-30 max-[900px]:min-h-14 max-[900px]:gap-2 max-[900px]:bg-z-bg max-[900px]:pt-[calc(0.375rem+env(safe-area-inset-top))] max-[900px]:pb-1.5 max-[700px]:px-4'>
      <Logo
        href={getDefaultDashboardRoute(tier)}
        className={cn(TOUCH_TARGET, 'min-w-0 min-[901px]:hidden [&_img]:h-6 [&_img]:object-left')}
      />
      <div className='relative max-w-[420px] flex-[1_1_280px] max-[900px]:hidden'>
        <span className='text-z-muted absolute top-[11px] left-[13px]'>
          <Icons.zSearch size={16} />
        </span>
        <input
          readOnly
          aria-label={t('search.aria')}
          placeholder={t('search.placeholder')}
          onClick={() => query.toggle()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') query.toggle();
          }}
          className='border-z-line bg-z-surface text-z-fg placeholder:text-z-ph focus-visible:outline-z-primary h-10 w-full cursor-pointer rounded-xl border pr-14 pl-10 text-sm focus-visible:outline-2'
        />
        <span className='border-z-line2 text-z-muted pointer-events-none absolute top-[9px] right-2.5 inline-flex h-[22px] items-center rounded-md border px-1.5 text-[11px]'>
          {t('search.shortcut')}
        </span>
      </div>
      <span className='flex-1' />
      <ZIconButton
        aria-label={t('search.aria')}
        onClick={() => query.toggle()}
        className='size-11 shrink-0 min-[901px]:hidden'
      >
        <Icons.zSearch size={18} />
      </ZIconButton>
      <div className='flex items-center gap-3 max-[900px]:hidden'>
        <PwaInstallButton />
        <LanguageSwitcher />
        <ThemeToggle />
      </div>
      <NotificationCenter />
      <MobileUserMenu
        name={name}
        email={email}
        initials={initials}
        tier={tier}
        onSignOut={onSignOut}
      />
    </header>
  );
}
