import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { COOKIE_NAME, defaultLocale, Locale, locales } from './config';

// Per-feature dictionaries in src/locales/<locale>/<name>.json, merged over the base file
const FEATURE_MESSAGE_FILES = [
  'portal',
  'home',
  'network',
  'trade',
  'walletCenter',
  'notificationsCenter',
  'settingsCenter'
] as const;

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(COOKIE_NAME)?.value as Locale | undefined;

  const locale = localeCookie && locales.includes(localeCookie) ? localeCookie : defaultLocale;

  const base = (await import(`../locales/${locale}.json`)).default;
  const features = await Promise.all(
    FEATURE_MESSAGE_FILES.map(
      async (name) => (await import(`../locales/${locale}/${name}.json`)).default
    )
  );

  return {
    locale,
    messages: Object.assign({}, base, ...features)
  };
});
