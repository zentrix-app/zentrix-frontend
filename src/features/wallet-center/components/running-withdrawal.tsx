'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';

import type { RunningWithdrawal as RunningWithdrawalData, WithdrawalStep } from '../types';
import { bscTxUrl, truncateHex } from '../format';
import { REQUIRED_BLOCK_CONFIRMATIONS } from '../constants';

interface RunningWithdrawalProps {
  withdrawal: RunningWithdrawalData;
}

const STEP_MARKER_MAP: Record<WithdrawalStep['state'], React.ReactNode> = {
  done: (
    <span className='bg-z-up-soft text-z-up inline-flex size-7 shrink-0 items-center justify-center rounded-full'>
      <Icons.zCheck size={14} strokeWidth={2.5} />
    </span>
  ),
  active: (
    <span className='border-z-info inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2'>
      <span className='bg-z-info size-2.5 rounded-full' />
    </span>
  ),
  pending: <span className='border-z-line2 size-7 shrink-0 rounded-full border-2' />
};

function StepMarker({ state }: { state: WithdrawalStep['state'] }) {
  return STEP_MARKER_MAP[state] ?? STEP_MARKER_MAP.pending;
}

export function RunningWithdrawal({ withdrawal }: RunningWithdrawalProps) {
  const t = useTranslations('walletCenter.running');
  const { confirmations, underReview } = withdrawal;

  function renderConfirmingHint() {
    if (underReview) return t('reviewHint');
    if (confirmations) {
      return t('blocks', { done: confirmations.done, required: confirmations.required });
    }
    return t('blocksRequired', { required: REQUIRED_BLOCK_CONFIRMATIONS });
  }

  function renderHint(step: WithdrawalStep) {
    if (step.key === 'confirming') return renderConfirmingHint();
    if (step.key === 'completed') {
      return t('completedHint');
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
          className={cn(zText.mono, zText.link)}
        >
          {truncateHex(step.txHash)}
        </a>
      </>
    );
  }

  return (
    <div className='bg-z-surface border-z-line rounded-2xl border px-5 py-[18px]'>
      <div className='mb-4 flex flex-wrap items-center justify-between gap-3'>
        <span className='flex items-center gap-2.5'>
          <span className={cn(zText.mono, 'font-bold')}>{withdrawal.code}</span>
          <ZPill tone={underReview ? 'warn' : 'info'} dot>
            {underReview ? t('statusReview') : t('status')}
          </ZPill>
        </span>
        <span className='num font-bold'>
          {t('amount', { amount: formatAmount(withdrawal.amount) })}{' '}
          <span className='text-z-muted font-medium'>
            {t('receive', { amount: formatAmount(withdrawal.received) })}
          </span>
        </span>
      </div>
      <ol className='flex flex-wrap gap-y-3'>
        {withdrawal.steps.map((step, index) => {
          const isLast = index === withdrawal.steps.length - 1;
          return (
            <li
              key={step.key}
              className='flex min-w-[150px] flex-1'
              aria-current={step.state === 'active' ? 'step' : undefined}
            >
              <div className='flex min-w-0 flex-col gap-2'>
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
                    'mx-2 mt-[13px] h-0.5 flex-1',
                    step.state === 'done' ? 'bg-z-up' : 'bg-z-line'
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
