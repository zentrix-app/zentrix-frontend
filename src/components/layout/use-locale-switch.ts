'use client';

import { useTransition } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { COOKIE_NAME, resolveLocale, type Locale } from '@/i18n/config';

const LOCALE_COOKIE_MAX_AGE_SECONDS = 365 * 24 * 60 * 60;

export function useLocaleSwitch() {
  const currentLocale = resolveLocale(useLocale());
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const selectLocale = (locale: Locale) => {
    if (locale === currentLocale) return;
    document.cookie = `${COOKIE_NAME}=${locale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
    startTransition(() => {
      router.refresh();
    });
  };

  return { currentLocale, isPending, selectLocale };
}
