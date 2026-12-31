'use client';

import { useTranslations } from 'next-intl';

import { ZButton, ZPill, zText, type ZTone } from '@/components/zentrix/primitives';
import { SupportLink } from '@/features/support/components/support-link';
import { SupportCategory } from '@/features/support/types';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import { WithdrawalOutcome, type RunningWithdrawal as RunningWithdrawalData } from '../types';
import { CancelWithdrawalButton } from './cancel-withdrawal-button';
import { WithdrawalStepper } from './withdrawal-stepper';

interface RunningWithdrawalProps {
  withdrawal: RunningWithdrawalData;
  // Missing while the backend has not told it
  requiredConfirmations?: number;
  // Missing while a new withdrawal is not possible
  onRetry?: () => void;
  onDismiss?: () => void;
}

interface StatusBadge {
  tone: ZTone;
  key:
    | 'status'
    | 'statusApproval'
    | 'statusQueued'
    | 'statusReview'
    | `outcome.${WithdrawalOutcome}`;
}

const OUTCOME_TONE: Record<WithdrawalOutcome, ZTone> = {
  [WithdrawalOutcome.COMPLETED]: 'up',
  [WithdrawalOutcome.REFUNDING]: 'warn',
  [WithdrawalOutcome.REFUNDED]: 'down',
  [WithdrawalOutcome.CANCELED]: 'neu'
};

function statusBadge(withdrawal: RunningWithdrawalData): StatusBadge {
  const { outcome, awaitingApproval, queue, underReview } = withdrawal;
  if (outcome) return { tone: OUTCOME_TONE[outcome], key: `outcome.${outcome}` };
  if (awaitingApproval) return { tone: 'warn', key: 'statusApproval' };
  if (queue) return { tone: 'warn', key: 'statusQueued' };
  if (underReview) return { tone: 'warn', key: 'statusReview' };
  return { tone: 'info', key: 'status' };
}

export function RunningWithdrawal({
  withdrawal,
  requiredConfirmations,
  onRetry,
  onDismiss
}: RunningWithdrawalProps) {
  const t = useTranslations('walletCenter.running');
  const tHistory = useTranslations('walletCenter.history');
  const { id, amount, received, outcome, queue, refundReason, refundNote } = withdrawal;
  const badge = statusBadge(withdrawal);
  const refunded = outcome === WithdrawalOutcome.REFUNDED;
  const paysOut = !outcome || outcome === WithdrawalOutcome.COMPLETED;
  const finished = outcome !== undefined && outcome !== WithdrawalOutcome.REFUNDING;
  const needsSupport = !finished || refunded;
  const note = footerNote();

  function footerNote(): string | null {
    if (refundReason) return tHistory(`refundReason.${refundReason}`);
    if (refundNote) return tHistory('refundNote', { reason: refundNote });
    return queue ? t('queueNote') : null;
  }

  return (
    <div className='bg-z-surface border-z-line rounded-2xl border px-5 py-[18px] max-[700px]:border-0 max-[700px]:p-1'>
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <span className='flex items-center gap-2.5'>
          <span className={cn(zText.mono, 'font-bold')}>{withdrawal.code}</span>
          <ZPill tone={badge.tone} dot>
            {t(badge.key)}
          </ZPill>
        </span>
        <span className='num font-bold'>
          {t('amount', { amount: formatAmount(amount) })}
          {paysOut && (
            <span className='text-z-muted font-medium'>
              {' '}
              {t('receive', { amount: formatAmount(received) })}
            </span>
          )}
        </span>
      </div>
      <WithdrawalStepper withdrawal={withdrawal} requiredConfirmations={requiredConfirmations} />
      {id && (
        <div className='border-z-line-soft mt-4 flex flex-wrap items-center justify-end gap-x-4 gap-y-2 border-t pt-3.5'>
          {note && (
            <span className='text-z-muted min-w-0 flex-1 text-[12px] break-words max-[700px]:basis-full'>
              {note}
            </span>
          )}
          {needsSupport && <SupportLink category={SupportCategory.WITHDRAWAL} reference={id} />}
          {withdrawal.awaitingApproval && <CancelWithdrawalButton id={id} amount={amount} />}
          {refunded && onRetry && (
            <ZButton size='sm' variant='soft' onClick={onRetry}>
              {t('retry')}
            </ZButton>
          )}
          {finished && onDismiss && (
            <ZButton size='sm' onClick={onDismiss}>
              {t('dismiss')}
            </ZButton>
          )}
        </div>
      )}
    </div>
  );
}
