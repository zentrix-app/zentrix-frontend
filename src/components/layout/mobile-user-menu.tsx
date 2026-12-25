'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import {
  SidebarUserMenu,
  type SidebarUserMenuProps
} from '@/components/layout/sidebar/sidebar-user-menu';
import { useLocaleSwitch } from '@/components/layout/use-locale-switch';
import { useInstallApp } from '@/components/pwa/use-install-app';
import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import { Theme, useTheme } from '@/hooks/use-theme';
import { localeLabels, locales } from '@/i18n/config';

const ITEM_CLASS = 'min-h-11 cursor-pointer gap-2.5';

function PreferenceItems() {
  const t = useTranslations('portal.theme');
  const { theme, toggleTheme } = useTheme();
  const { currentLocale, selectLocale } = useLocaleSwitch();
  const isLight = theme === Theme.Light;
  const ThemeIcon = isLight ? Icons.zMoon : Icons.zSun;

  return (
    <>
      {locales.map((locale) => (
        <DropdownMenuItem key={locale} onClick={() => selectLocale(locale)} className={ITEM_CLASS}>
          <span className='w-4 text-center text-base'>{localeLabels[locale].flag}</span>
          <span className='flex-1'>{localeLabels[locale].label}</span>
          {locale === currentLocale && <Icons.check className='text-primary size-4' />}
        </DropdownMenuItem>
      ))}
      <DropdownMenuSeparator />
      <DropdownMenuItem onClick={toggleTheme} className={ITEM_CLASS}>
        <ThemeIcon className='size-4' />
        {isLight ? t('switchToDark') : t('switchToLight')}
      </DropdownMenuItem>
    </>
  );
}

/** Account menu that also holds the header preferences hidden below 900px. */
export function MobileUserMenu(props: Omit<SidebarUserMenuProps, 'compact' | 'children'>) {
  const t = useTranslations('pwa');
  // Stays mounted: the browser fires beforeinstallprompt once, before the menu is ever opened
  const { canInstall, install } = useInstallApp();

  return (
    <SidebarUserMenu {...props} compact>
      <PreferenceItems />
      {canInstall && (
        <DropdownMenuItem onClick={install} className={ITEM_CLASS}>
          <Icons.download className='size-4' />
          {t('installApp')}
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
    </SidebarUserMenu>
  );
}
