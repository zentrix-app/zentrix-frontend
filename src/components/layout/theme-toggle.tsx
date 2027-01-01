'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { DEFAULT_THEME } from '@/hooks/theme-core';
import { Theme, useTheme } from '@/hooks/use-theme';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const t = useTranslations('portal.theme');
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // The server cannot know the stored theme, so the first render must match its default markup
  const isLight = (mounted ? theme : DEFAULT_THEME) === Theme.Light;

  return (
    <button
      type='button'
      onClick={toggleTheme}
      aria-label={isLight ? t('switchToDark') : t('switchToLight')}
      title={isLight ? t('switchToDark') : t('switchToLight')}
      className={cn(
        'border-z-line bg-z-surface text-z-text2 hover:bg-z-hover hover:text-z-fg inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border transition-colors',
        className
      )}
    >
      <span className='relative flex h-4 w-4 items-center justify-center'>
        {mounted ? (
          isLight ? (
            <Icons.zSun className='h-4 w-4 text-z-warn transition-transform duration-300' />
          ) : (
            <Icons.zMoon className='text-z-primary h-4 w-4 transition-transform duration-300' />
          )
        ) : (
          <Icons.zMoon className='h-4 w-4 opacity-0' />
        )}
      </span>
    </button>
  );
}
