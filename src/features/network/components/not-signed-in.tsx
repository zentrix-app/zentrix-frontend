import { useTranslations } from 'next-intl';

/** Second line under the name of a member the broker reported who never opened Zentrix. */
export function NotSignedIn() {
  const t = useTranslations('network');
  return <span className='text-z-muted block truncate text-[11px]'>{t('notSignedIn')}</span>;
}
