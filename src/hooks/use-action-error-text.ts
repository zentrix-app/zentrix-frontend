'use client';

import { useTranslations } from 'next-intl';
import { actionErrorKey } from '@/lib/services/load-error';

/** Says why a save or send failed, for the description of an error toast. */
export function useActionErrorText(): (error: unknown) => string {
  const t = useTranslations('common');
  return (error) => t(actionErrorKey(error));
}
