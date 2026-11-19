'use client';

import * as React from 'react';
import { useTheme } from 'next-themes';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { gsap, MOTION_OK, useGSAP } from '@/components/zentrix/motion';
import { ZIconButton } from '@/components/zentrix/primitives';

export function ThemeToggle() {
  const t = useTranslations('portal');
  const { resolvedTheme, setTheme } = useTheme();
  const iconRef = React.useRef<HTMLSpanElement>(null);
  const { contextSafe } = useGSAP({ scope: iconRef });

  const toggle = contextSafe(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
    if (!window.matchMedia(MOTION_OK).matches) return;
    gsap.fromTo(
      iconRef.current,
      { rotate: -90, scale: 0.6 },
      { rotate: 0, scale: 1, duration: 0.5, ease: 'back.out(2.2)', clearProps: 'transform' }
    );
  });

  return (
    <ZIconButton aria-label={t('themeToggle')} title={t('themeToggle')} onClick={toggle}>
      {/* Icons swap via the .dark class so SSR and client markup match */}
      <span ref={iconRef} className='inline-flex'>
        <Icons.moon className='size-[18px] dark:hidden' stroke={1.75} />
        <Icons.sun className='hidden size-[18px] dark:block' stroke={1.75} />
      </span>
    </ZIconButton>
  );
}
