'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

import { formatBalance } from '../format';
import { WithdrawLock } from '../types';

// Locks the user resolves in Settings (adding or verifying a payout wallet)
const SETTINGS_LINK_LOCKS: ReadonlySet<WithdrawLock> = new Set([
  WithdrawLock.NO_WALLET,
  WithdrawLock.UNVERIFIED,
  WithdrawLock.UNLINKED
]);

interface WithdrawLockNoteProps {
  lock: WithdrawLock;
  available: number;
}

export function WithdrawLockNote({ lock, available }: WithdrawLockNoteProps) {
  const t = useTranslations('walletCenter.form');
  const isNegative = lock === WithdrawLock.NEGATIVE;
  const isUnlinked = lock === WithdrawLock.UNLINKED;

  return (
    <ZNote
      id='withdraw-lock'
      className={cn(
        'text-z-text2',
        isNegative ? 'border-z-down-soft bg-z-down-soft' : 'border-z-warn-soft bg-z-warn-soft'
      )}
    >
      <Icons.zInfo
        size={14}
        className={cn('mt-0.5 shrink-0', isNegative ? 'text-z-down' : 'text-z-warn')}
      />
      <span className='min-w-0'>
        {t(`lock.${lock}`, { balance: formatBalance(available) })}
        {isUnlinked && (
          <>
            {' '}
            <Link
              href={`${ROUTES.DASHBOARD.OVERVIEW}#link-agent`}
              className={cn(zText.link, 'font-semibold')}
            >
              {t('lock.linkAgent')}
            </Link>
            {' · '}
          </>
        )}
        {SETTINGS_LINK_LOCKS.has(lock) && (
          <>
            {!isUnlinked && ' '}
            <Link href={ROUTES.DASHBOARD.SETTING} className={cn(zText.link, 'font-semibold')}>
              {t('lock.settingsLink')}
            </Link>
          </>
        )}
      </span>
    </ZNote>
  );
}
