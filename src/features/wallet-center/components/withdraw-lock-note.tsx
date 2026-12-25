'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { cn } from '@/lib/utils';

import { formatBalance } from '../format';
import { WithdrawLock } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

// Locks resolved directly via the in-place wallet verification dialog
const WALLET_DIALOG_LOCKS: ReadonlySet<WithdrawLock> = new Set([
  WithdrawLock.NO_WALLET,
  WithdrawLock.UNVERIFIED
]);

interface WithdrawLockNoteProps {
  lock: WithdrawLock;
  available: number;
  onOpenWalletDialog?: () => void;
}

export function WithdrawLockNote({ lock, available, onOpenWalletDialog }: WithdrawLockNoteProps) {
  const t = useTranslations('walletCenter.form');
  const isNegative = lock === WithdrawLock.NEGATIVE;
  const isUnlinked = lock === WithdrawLock.UNLINKED;
  const canOpenWalletDialog = WALLET_DIALOG_LOCKS.has(lock) && Boolean(onOpenWalletDialog);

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
              href={`${ROUTES.DASHBOARD.TRADES}#link-agent`}
              className={cn(zText.link, 'font-semibold')}
            >
              {t('lock.linkAgent')}
            </Link>
          </>
        )}
        {canOpenWalletDialog && (
          <>
            {' '}
            <button
              type='button'
              onClick={onOpenWalletDialog}
              className={cn(
                TOUCH_TARGET,
                zText.link,
                'cursor-pointer border-0 bg-transparent p-0 text-inherit font-semibold'
              )}
            >
              {t('addWallet')}
            </button>
          </>
        )}
      </span>
    </ZNote>
  );
}
