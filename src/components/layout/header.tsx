'use client';

import { useKBar } from 'kbar';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { NotificationCenter } from '@/features/notifications/components/notification-center';
import { PwaInstallButton } from '@/components/pwa/pwa-install-button';
import { PwaUpdateButton } from '@/components/pwa/pwa-update-button';
import { LanguageSwitcher } from './language-switcher';

export default function Header() {
  const t = useTranslations('portal');
  const { query } = useKBar();

  return (
    <header className='border-z-line-soft flex min-h-[68px] flex-wrap items-center gap-3 border-b px-8 py-3 max-[700px]:px-4'>
      <div className='relative max-w-[420px] flex-[1_1_280px]'>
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
      <PwaUpdateButton />
      <PwaInstallButton />
      <LanguageSwitcher />
      <NotificationCenter />
    </header>
  );
}
