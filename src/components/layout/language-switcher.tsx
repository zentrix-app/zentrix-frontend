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
import { Button } from '@/components/ui/button';
import { COOKIE_NAME, localeLabels, locales, Locale } from '@/i18n/config';
import { Icons } from '@/components/icons';

export function LanguageSwitcher() {
  const currentLocale = useLocale() as Locale;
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
        <Button
          variant='ghost'
          size='sm'
          className='h-9 gap-1.5 px-2 text-xs font-medium'
          disabled={isPending}
        >
          <span className='text-base'>{activeLabel.flag}</span>
          <span className='hidden sm:inline-block'>{activeLabel.label}</span>
          <Icons.chevronDown className='h-3.5 w-3.5 opacity-60' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-36'>
        {locales.map((loc) => {
          const item = localeLabels[loc];
          const isSelected = loc === currentLocale;
          return (
            <DropdownMenuItem
              key={loc}
              onClick={() => handleSelectLocale(loc)}
              className='flex cursor-pointer items-center justify-between'
            >
              <span className='flex items-center gap-2'>
                <span className='text-base'>{item.flag}</span>
                <span>{item.label}</span>
              </span>
              {isSelected && <Icons.check className='text-primary h-4 w-4' />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
