'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZSegmented, zText } from '@/components/zentrix/primitives';
import { COOKIE_NAME, localeLabels, locales, type Locale } from '@/i18n/config';

type ThemeChoice = 'light' | 'dark' | 'system';

const THEME_ICON = { light: Icons.sun, dark: Icons.moon, system: Icons.laptop } as const;

const noopSubscribe = (): (() => void) => () => {};

// True only after hydration, so the stored theme never mismatches SSR markup
function useMounted(): boolean {
  return React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

function isThemeChoice(value: string | undefined): value is ThemeChoice {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function AppearanceCard() {
  const t = useTranslations('settingsCenter.appearance');
  const router = useRouter();
  const locale = useLocale() as Locale;
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const [isPending, startTransition] = React.useTransition();

  const themeValue = mounted && isThemeChoice(theme) ? theme : 'unset';

  function handleLocale(next: Locale): void {
    if (next === locale) return;
    document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=31536000; SameSite=Lax`;
    startTransition(() => router.refresh());
  }

  const themeOptions = (['light', 'dark', 'system'] as const).map((value) => {
    const Icon = THEME_ICON[value];
    return {
      value,
      label: (
        <span className='inline-flex items-center gap-1.5'>
          <Icon size={15} stroke={1.75} aria-hidden='true' />
          {t(`theme.${value}`)}
        </span>
      )
    };
  });

  return (
    <ZCard aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-4'>
        <div>
          <div className={zText.label}>{t('theme.label')}</div>
          <ZSegmented<ThemeChoice | 'unset'>
            value={themeValue}
            onValueChange={(value) => {
              if (value !== 'unset') setTheme(value);
            }}
            options={themeOptions}
            ariaLabel={t('theme.label')}
            className='flex w-full [&>button]:flex-1 [&>button]:px-2'
          />
        </div>
        <div>
          <div className={zText.label}>{t('language.label')}</div>
          <ZSegmented
            value={locale}
            onValueChange={handleLocale}
            options={locales.map((value) => ({ value, label: localeLabels[value].label }))}
            ariaLabel={t('language.label')}
            className='flex w-full [&>button]:flex-1 [&>button]:px-2'
          />
          {isPending && (
            <div role='status' className='text-z-muted mt-2 text-[12px]'>
              {t('language.switching')}
            </div>
          )}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
