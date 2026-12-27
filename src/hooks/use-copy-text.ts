'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

/** Copies text and tells the user whether it worked; browsers may block the clipboard. */
export function useCopyText() {
  const t = useTranslations('common');

  return async function copyText(text: string, copiedMessage: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(copiedMessage);
    } catch {
      toast.error(t('copyFailed'));
    }
  };
}
