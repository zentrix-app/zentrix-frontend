'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';

import { zText } from '@/components/zentrix/primitives';
import { truncateHex } from '@/lib/format-address';
import { formatDateTime } from '@/lib/format-date';
import { formatAmount } from '@/lib/format-number';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

import { bscTxUrl } from '../format';
import {
  WithdrawalStepKey,
  WithdrawalStepState,
  type RunningWithdrawal,
  type WithdrawalStep
} from '../types';

interface WithdrawalStepHintProps {
  step: WithdrawalStep;
  withdrawal: RunningWithdrawal;
  requiredConfirmations?: number;
}

/** The small line under a step: when it happened, or what it is waiting for. */
export function WithdrawalStepHint({
  step,
  withdrawal,
  requiredConfirmations
}: WithdrawalStepHintProps) {
  const t = useTranslations('walletCenter.running');
  const { state, time, txHash } = step;
  const { queue, underReview, confirmations } = withdrawal;

  function sentHint(): React.ReactNode {
    if (!txHash) return time;
    return (
      <>
        {time && `${time} · `}
        <a
          href={bscTxUrl(txHash)}
          target='_blank'
          rel='noopener noreferrer'
          aria-label={t('viewTx', { hash: truncateHex(txHash) })}
          className={cn(TOUCH_TARGET, zText.mono, zText.link)}
        >
          {truncateHex(txHash)}
        </a>
      </>
    );
  }

  function sendingHint(): React.ReactNode {
    if (underReview) return t('reviewHint');
    if (!queue) return t('sendingHint');
    return (
      <>
        {t(`queueReason.${queue.reason ?? 'UNKNOWN'}`)}
        {queue.nextAttemptAt && (
          <span className='num block'>
            {t('nextAttempt', { time: formatDateTime(queue.nextAttemptAt) })}
          </span>
        )}
      </>
    );
  }

  function blocksHint(): React.ReactNode {
    return requiredConfirmations
      ? t('blocksRequired', { required: requiredConfirmations })
      : t('blocksWaiting');
  }

  function confirmingHint(): React.ReactNode {
    if (underReview) return t('reviewHint');
    if (confirmations) return t('blocks', { ...confirmations });
    return blocksHint();
  }

  const { DONE, ACTIVE, PENDING, FAILED } = WithdrawalStepState;
  const hints: Record<
    WithdrawalStepKey,
    Partial<Record<WithdrawalStepState, () => React.ReactNode>>
  > = {
    [WithdrawalStepKey.CREATED]: {},
    [WithdrawalStepKey.APPROVAL]: { [ACTIVE]: () => t('approvalHint') },
    [WithdrawalStepKey.BROADCAST]: {
      [DONE]: sentHint,
      [ACTIVE]: sendingHint,
      [FAILED]: () => t('notSentHint')
    },
    [WithdrawalStepKey.CONFIRMING]: {
      [DONE]: () =>
        requiredConfirmations ? t('blocksDone', { required: requiredConfirmations }) : null,
      [ACTIVE]: confirmingHint,
      [PENDING]: blocksHint,
      [FAILED]: () => t('chainFailedHint')
    },
    [WithdrawalStepKey.COMPLETED]: { [DONE]: () => withTime(t('completedHint')) },
    [WithdrawalStepKey.REFUND]: {
      [DONE]: () => withTime(t('refundedHint', { amount: formatAmount(withdrawal.amount) })),
      [ACTIVE]: () => t('refundingHint', { amount: formatAmount(withdrawal.amount) })
    }
  };

  function withTime(text: string): React.ReactNode {
    return (
      <>
        {text}
        {time && <span className='num block'>{time}</span>}
      </>
    );
  }

  return hints[step.key][state]?.() ?? time ?? null;
}
