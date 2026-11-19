'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';

export function StatementButton() {
  const t = useTranslations('walletCenter.page');

  return (
    <ZButton onClick={() => toast(t('statementToast'))}>
      <Icons.zDownload size={16} /> {t('statement')}
    </ZButton>
  );
}
