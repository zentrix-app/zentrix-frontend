'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZNote, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatDateTime } from '@/lib/format-date';
import { cn } from '@/lib/utils';

import { formatBalance } from '../format';
import { WithdrawLock } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

// Locks resolved directly via the in-place wallet verification dialog
const WALLET_DIALOG_LOCKS: ReadonlySet<WithdrawLock> = new Set([
  WithdrawLock.NO_WALLET,
  WithdrawLock.UNVERIFIED
]);

const DANGER_LOCKS: ReadonlySet<WithdrawLock> = new Set([
  WithdrawLock.NEGATIVE,
  WithdrawLock.FROZEN
]);

// Locks an identity check resolves
const KYC_LINK_KEY: ReadonlyMap<WithdrawLock, 'lock.startKyc' | 'lock.viewKyc'> = new Map([
  [WithdrawLock.KYC_REQUIRED, 'lock.startKyc'],
  [WithdrawLock.KYC_PENDING, 'lock.viewKyc']
]);

interface WithdrawLockNoteProps {
  id?: string;
  lock: WithdrawLock;
  available: number;
  // When a cooling down wallet can be used
  usableAt?: string;
  onOpenWalletDialog?: () => void;
}

export function WithdrawLockNote({
  id = 'withdraw-lock',
  lock,
  available,
  usableAt,
  onOpenWalletDialog
}: WithdrawLockNoteProps) {
  const t = useTranslations('walletCenter.form');
  const kycLinkKey = KYC_LINK_KEY.get(lock);
  const isDanger = DANGER_LOCKS.has(lock);
  const isUnlinked = lock === WithdrawLock.UNLINKED;
  const canOpenWalletDialog = WALLET_DIALOG_LOCKS.has(lock) && Boolean(onOpenWalletDialog);

  return (
    <ZNote
      id={id}
      className={cn(
        'text-z-text2',
        isDanger ? 'border-z-down-soft bg-z-down-soft' : 'border-z-warn-soft bg-z-warn-soft'
      )}
    >
      <Icons.zInfo
        size={14}
        className={cn('mt-0.5 shrink-0', isDanger ? 'text-z-down' : 'text-z-warn')}
      />
      <span className='min-w-0'>
        {t(`lock.${lock}`, {
          balance: formatBalance(available),
          time: usableAt ? formatDateTime(usableAt) : ''
        })}
        {kycLinkKey && (
          <>
            {' '}
            <Link
              href={ROUTES.DASHBOARD.KYC}
              className={cn(TOUCH_TARGET, zText.link, 'inline-block font-semibold')}
            >
              {t(kycLinkKey)}
            </Link>
          </>
        )}
        {isUnlinked && (
          <>
            {' '}
            <Link
              href={`${ROUTES.DASHBOARD.TRADES}#link-agent`}
              className={cn(TOUCH_TARGET, zText.link, 'inline-block font-semibold')}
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
