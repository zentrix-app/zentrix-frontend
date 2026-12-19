'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { COOKIE_NAME, resolveLocale, type Locale } from '@/i18n/config';

const LOCALE_COOKIE_MAX_AGE_SECONDS = 31536000;

/** Language switching: persists the locale cookie and refreshes the route. */
export function useLocaleSwitch() {
  const router = useRouter();
  const locale = resolveLocale(useLocale());
  const [isPending, startTransition] = React.useTransition();

  function switchLocale(next: Locale): void {
    if (next === locale) return;
    document.cookie = `${COOKIE_NAME}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
    startTransition(() => router.refresh());
  }

  return { locale, isPending, switchLocale };
}

/** Copies a referral code to the clipboard and reports the outcome with a toast. */
export function useCopyCode() {
  const t = useTranslations('settingsCenter.account');

  return async function copyCode(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(t('copied', { code }));
    } catch {
      toast.error(t('copyFailed'));
    }
  };
}
