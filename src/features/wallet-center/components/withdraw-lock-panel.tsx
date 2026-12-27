'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZButton, ZNote } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatDateTime } from '@/lib/format-date';
import { cn } from '@/lib/utils';

import { WithdrawLock } from '../types';

const DANGER_LOCKS: ReadonlySet<WithdrawLock> = new Set([
  WithdrawLock.NEGATIVE,
  WithdrawLock.FROZEN
]);

const ACTION_HREF = {
  [WithdrawLock.KYC_REQUIRED]: ROUTES.DASHBOARD.KYC,
  [WithdrawLock.KYC_PENDING]: ROUTES.DASHBOARD.KYC,
  [WithdrawLock.FROZEN]: ROUTES.DASHBOARD.SUPPORT
} as const;

export interface WithdrawLockPanelProps {
  lock: WithdrawLock;
  // When a cooling down wallet can be used
  usableAt?: string;
  onOpenWalletDialog: () => void;
  onRetry: () => void;
}

/** Why nothing can be withdrawn, and the one step that helps; a wait has no step. */
export function WithdrawLockPanel({
  lock,
  usableAt,
  onOpenWalletDialog,
  onRetry
}: WithdrawLockPanelProps) {
  const t = useTranslations('walletCenter.form');
  const isDanger = DANGER_LOCKS.has(lock);

  function renderAction() {
    switch (lock) {
      case WithdrawLock.NO_WALLET:
      case WithdrawLock.UNVERIFIED:
      case WithdrawLock.LOAD_FAILED:
        return (
          <ZButton
            variant='primary'
            size='lg'
            className='w-full'
            onClick={lock === WithdrawLock.LOAD_FAILED ? onRetry : onOpenWalletDialog}
          >
            {t(`lockAction.${lock}`)}
          </ZButton>
        );
      case WithdrawLock.KYC_REQUIRED:
      case WithdrawLock.KYC_PENDING:
      case WithdrawLock.FROZEN:
        return (
          <ZButton asChild variant='primary' size='lg' className='w-full'>
            <Link href={ACTION_HREF[lock]}>{t(`lockAction.${lock}`)}</Link>
          </ZButton>
        );
      default:
        return null;
    }
  }

  return (
    <>
      <ZNote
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
          {t(`lock.${lock}`, { time: usableAt ? formatDateTime(usableAt) : '' })}
        </span>
      </ZNote>
      {renderAction()}
    </>
  );
}
