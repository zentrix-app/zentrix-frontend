'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import {
  WithdrawalStepKey,
  WithdrawalStepState,
  type RunningWithdrawal as RunningWithdrawalData,
  type WithdrawalQueue,
  type WithdrawalStep
} from '../types';
import { truncateHex } from '@/lib/format-address';
import { bscTxUrl } from '../format';
import { formatDateTime } from '@/lib/format-date';
import { SupportLink } from '@/features/support/components/support-link';
import { SupportCategory } from '@/features/support/types';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { CancelWithdrawalButton } from './cancel-withdrawal-button';

interface RunningWithdrawalProps {
  withdrawal: RunningWithdrawalData;
  requiredConfirmations?: number;
}

const STEP_MARKER_MAP: Record<WithdrawalStep['state'], React.ReactNode> = {
  [WithdrawalStepState.DONE]: (
    <span className='bg-z-up-soft text-z-up inline-flex size-7 shrink-0 items-center justify-center rounded-full'>
      <Icons.zCheck size={14} strokeWidth={2.5} />
    </span>
  ),
  [WithdrawalStepState.ACTIVE]: (
    <span className='border-z-info inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2'>
      <span className='bg-z-info size-2.5 rounded-full' />
    </span>
  ),
  [WithdrawalStepState.PENDING]: (
    <span className='border-z-line2 size-7 shrink-0 rounded-full border-2' />
  )
};

function StepMarker({ state }: { state: WithdrawalStep['state'] }) {
  return STEP_MARKER_MAP[state] ?? STEP_MARKER_MAP[WithdrawalStepState.PENDING];
}

export function RunningWithdrawal({ withdrawal, requiredConfirmations }: RunningWithdrawalProps) {
  const t = useTranslations('walletCenter.running');
  const { confirmations, underReview, awaitingApproval, queue } = withdrawal;

  function statusLabel(): string {
    if (awaitingApproval) return t('statusApproval');
    if (queue) return t('statusQueued');
    return underReview ? t('statusReview') : t('status');
  }

  function renderQueueHint({ reason, nextAttemptAt }: WithdrawalQueue) {
    return (
      <>
        {t(`queueReason.${reason ?? 'UNKNOWN'}`)}
        {nextAttemptAt && (
          <span className='num block'>
            {t('nextAttempt', { time: formatDateTime(nextAttemptAt) })}
          </span>
        )}
      </>
    );
  }

  function renderConfirmingHint() {
    if (underReview) return t('reviewHint');
    if (confirmations) {
      return t('blocks', { done: confirmations.done, required: confirmations.required });
    }
    return requiredConfirmations
      ? t('blocksRequired', { required: requiredConfirmations })
      : t('blocksWaiting');
  }

  function renderHint(step: WithdrawalStep) {
    if (step.key === WithdrawalStepKey.CONFIRMING) return renderConfirmingHint();
    if (step.key === WithdrawalStepKey.COMPLETED) {
      return t('completedHint');
    }
    if (step.key === WithdrawalStepKey.BROADCAST) {
      if (awaitingApproval) return t('approvalHint');
      if (queue) return renderQueueHint(queue);
    }
    if (!step.txHash) return step.time;

    return (
      <>
        {step.time} ·{' '}
        <a
          href={bscTxUrl(step.txHash)}
          target='_blank'
          rel='noopener noreferrer'
          aria-label={t('viewTx', { hash: truncateHex(step.txHash) })}
          className={cn(TOUCH_TARGET, zText.mono, zText.link)}
        >
          {truncateHex(step.txHash)}
        </a>
      </>
    );
  }

  return (
    <div className='bg-z-surface border-z-line rounded-2xl border px-5 py-[18px] max-[700px]:border-0 max-[700px]:p-1'>
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <span className='flex items-center gap-2.5'>
          <span className={cn(zText.mono, 'font-bold')}>{withdrawal.code}</span>
          <ZPill tone={underReview || awaitingApproval || queue ? 'warn' : 'info'} dot>
            {statusLabel()}
          </ZPill>
        </span>
        <span className='num font-bold'>
          {t('amount', { amount: formatAmount(withdrawal.amount) })}{' '}
          <span className='text-z-muted font-medium'>
            {t('receive', { amount: formatAmount(withdrawal.received) })}
          </span>
        </span>
      </div>
      <ol className='flex flex-wrap gap-y-3 max-[700px]:flex-col'>
        {withdrawal.steps.map((step, index) => {
          const isLast = index === withdrawal.steps.length - 1;
          return (
            <li
              key={step.key}
              className='flex min-w-[150px] flex-1 max-[700px]:flex-none'
              aria-current={step.state === WithdrawalStepState.ACTIVE ? 'step' : undefined}
            >
              <div className='flex min-w-0 flex-col gap-2 max-[700px]:flex-row max-[700px]:gap-3'>
                <StepMarker state={step.state} />
                <div>
                  <div className='text-[13px] font-semibold'>{t(`steps.${step.key}`)}</div>
                  <div className='text-z-muted text-[11px]'>{renderHint(step)}</div>
                </div>
              </div>
              {!isLast && (
                <span
                  aria-hidden='true'
                  className={cn(
                    'mx-2 mt-[13px] h-0.5 flex-1 max-[700px]:hidden',
                    step.state === WithdrawalStepState.DONE ? 'bg-z-up' : 'bg-z-line'
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
      {(queue || withdrawal.id) && (
        <div className='border-z-line-soft mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-3.5'>
          <span className='text-z-muted min-w-0 flex-1 text-[12px]'>{queue && t('queueNote')}</span>
          {withdrawal.id && (
            <SupportLink category={SupportCategory.WITHDRAWAL} reference={withdrawal.id} />
          )}
          {awaitingApproval && withdrawal.id && (
            <CancelWithdrawalButton id={withdrawal.id} amount={withdrawal.amount} />
          )}
        </div>
      )}
    </div>
  );
}
