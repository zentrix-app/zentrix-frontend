import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { COOKIE_NAME, resolveLocale } from './config';

export const DOMAIN_NAMESPACES = [
  'common',
  'auth',
  'portal',
  'home',
  'cashflowAgent',
  'network',
  'exchange',
  'trade',
  'walletCenter',
  'notifications',
  'notificationsCenter',
  'settingsCenter',
  'feedback',
  'offline'
] as const;

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const locale = resolveLocale(cookieStore.get(COOKIE_NAME)?.value);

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
