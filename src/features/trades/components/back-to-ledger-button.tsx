'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { useLedgerReturnHref } from '../ledger-return';

export function BackToLedgerButton() {
  const t = useTranslations('trade.actions');
  const href = useLedgerReturnHref();

  return (
    <ZButton asChild>
      <Link href={href}>
        <Icons.chevronLeft size={16} />
        {t('back')}
      </Link>
    </ZButton>
  );
}
