'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton, zPhoneIconOnly } from '@/components/zentrix/primitives';
import { useCopyText } from '@/hooks/use-copy-text';

export function CopyLinkButton() {
  const t = useTranslations('trade.actions');
  const copyText = useCopyText();

  return (
    <ZButton
      type='button'
      onClick={() => void copyText(window.location.href, t('copied'))}
      className={zPhoneIconOnly.button}
    >
      <Icons.zCopy size={16} />
      <span className={zPhoneIconOnly.label}>{t('copyLink')}</span>
    </ZButton>
  );
}
