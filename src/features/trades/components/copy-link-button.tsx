'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';

export function CopyLinkButton() {
  const t = useTranslations('trade.actions');

  async function handleCopy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(t('copied'));
    } catch {
      toast.error(t('copyFailed'));
    }
  }

  return (
    <ZButton type='button' onClick={handleCopy}>
      <Icons.zCopy size={16} />
      {t('copyLink')}
    </ZButton>
  );
}
