'use client';

import { useTranslations } from 'next-intl';

import { ZButton } from '@/components/zentrix/primitives';

import type { WithdrawLock } from '../types';
import { WithdrawLockPanel, type WithdrawLockPanelProps } from './withdraw-lock-panel';

interface PhoneWithdrawActionProps extends Omit<WithdrawLockPanelProps, 'lock'> {
  lock: WithdrawLock | null;
  // The lock is not known until everything it depends on has loaded
  loading: boolean;
  onWithdraw: () => void;
}

/** The one main action under the balance on phones: withdraw, or what is needed first. */
export function PhoneWithdrawAction({
  lock,
  loading,
  onWithdraw,
  ...panel
}: PhoneWithdrawActionProps) {
  const t = useTranslations('walletCenter.phone');

  return (
    <div className='flex w-full flex-col gap-3 min-[701px]:hidden'>
      {lock && !loading ? (
        <WithdrawLockPanel lock={lock} {...panel} />
      ) : (
        <ZButton
          variant='primary'
          size='lg'
          className='w-full'
          disabled={loading}
          onClick={onWithdraw}
        >
          {t('withdraw')}
        </ZButton>
      )}
    </div>
  );
}
