'use client';

import { useTranslations } from 'next-intl';

import { ZButton } from '@/components/zentrix/primitives';

import { WithdrawLock } from '../types';
import { WithdrawLockNote } from './withdraw-lock-note';

const LOCK_NOTE_ID = 'withdraw-lock-phone';

// Locks the main button resolves itself
const WALLET_LOCK_LABEL: ReadonlyMap<WithdrawLock, 'addWallet' | 'verifyWallet'> = new Map([
  [WithdrawLock.NO_WALLET, 'addWallet'],
  [WithdrawLock.UNVERIFIED, 'verifyWallet']
] as const);

interface PhoneWithdrawActionProps {
  available: number;
  lock: WithdrawLock | null;
  // The lock is not known until the balance and the wallets have loaded
  loading: boolean;
  usableAt?: string;
  onWithdraw: () => void;
  onOpenWalletDialog: () => void;
}

/** The one main action under the balance on phones: withdraw, or what is needed first. */
export function PhoneWithdrawAction({
  available,
  lock,
  loading,
  usableAt,
  onWithdraw,
  onOpenWalletDialog
}: PhoneWithdrawActionProps) {
  const t = useTranslations('walletCenter.phone');
  const walletLabel = lock && !loading ? WALLET_LOCK_LABEL.get(lock) : undefined;
  const blocked = !loading && lock !== null && !walletLabel;

  return (
    <div className='flex w-full flex-col gap-3 min-[701px]:hidden'>
      <ZButton
        variant='primary'
        size='lg'
        className='w-full'
        disabled={loading || blocked}
        aria-describedby={blocked ? LOCK_NOTE_ID : undefined}
        onClick={walletLabel ? onOpenWalletDialog : onWithdraw}
      >
        {t(walletLabel ?? 'withdraw')}
      </ZButton>
      {blocked && (
        <WithdrawLockNote id={LOCK_NOTE_ID} lock={lock} available={available} usableAt={usableAt} />
      )}
    </div>
  );
}
