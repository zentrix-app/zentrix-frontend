import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { COOKIE_NAME, defaultLocale, Locale, locales } from './config';

export const DOMAIN_NAMESPACES = [
  'common',
  'auth',
  'portal',
  'overview',
  'home',
  'network',
  'exchange',
  'trade',
  'wallet',
  'walletCenter',
  'notifications',
  'notificationsCenter',
  'settingsCenter',
  'offline'
] as const;

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(COOKIE_NAME)?.value as Locale | undefined;

  const locale = localeCookie && locales.includes(localeCookie) ? localeCookie : defaultLocale;

  const namespaceModules = await Promise.all(
    DOMAIN_NAMESPACES.map(
      async (name) => (await import(`../locales/${locale}/${name}.json`)).default
    )
  );

  return {
    locale,
    messages: Object.assign({}, ...namespaceModules)
  };
});
