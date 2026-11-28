'use client';

import React, { useTransition } from 'react';
import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { COOKIE_NAME, localeLabels, locales, resolveLocale, type Locale } from '@/i18n/config';
import { Icons } from '@/components/icons';

export function LanguageSwitcher() {
  const currentLocale = resolveLocale(useLocale());
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSelectLocale = (newLocale: Locale) => {
    if (newLocale === currentLocale) return;

    // Set cookie for 1 year
    document.cookie = `${COOKIE_NAME}=${newLocale}; path=/; max-age=31536000; SameSite=Lax`;

    startTransition(() => {
      router.refresh();
    });
  };

  const activeLabel = localeLabels[currentLocale] || localeLabels.vi;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          aria-label={activeLabel.label}
          disabled={isPending}
          className='border-z-line bg-z-surface text-z-text2 hover:bg-z-hover hover:text-z-fg inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium disabled:opacity-60'
        >
          <Icons.zGlobe size={16} />
          {currentLocale.toUpperCase()}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-44 min-w-[176px]'>
        {locales.map((loc) => {
          const item = localeLabels[loc];
          const isSelected = loc === currentLocale;
          return (
            <DropdownMenuItem
              key={loc}
              onClick={() => handleSelectLocale(loc)}
              className='flex cursor-pointer items-center justify-between gap-3'
            >
              <span className='flex items-center gap-2.5 whitespace-nowrap'>
                <span className='text-base'>{item.flag}</span>
                <span className='text-sm font-medium'>{item.label}</span>
              </span>
              {isSelected && <Icons.check className='text-primary h-4 w-4 shrink-0' />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
