'use client';

import type * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { usePop } from '@/components/zentrix/motion';
import { cn } from '@/lib/utils';

import { WithdrawalStepKey, WithdrawalStepState, type RunningWithdrawal } from '../types';
import { WithdrawalStepHint } from './withdrawal-step-hint';

const { DONE, ACTIVE, PENDING, FAILED } = WithdrawalStepState;

const MARKER_CLASS: Record<WithdrawalStepState, string> = {
  [DONE]: 'bg-z-up-soft text-z-up',
  [ACTIVE]: 'border-2 border-current',
  [PENDING]: 'border-z-line2 border-2',
  [FAILED]: 'bg-z-down-soft text-z-down'
};

const LINE_CLASS: Record<WithdrawalStepState, string> = {
  [DONE]: 'bg-z-up',
  [ACTIVE]: 'scale-0',
  [PENDING]: 'scale-0',
  [FAILED]: 'bg-z-down'
};

const MARKER_ICON: Partial<Record<WithdrawalStepState, React.ReactNode>> = {
  [DONE]: <Icons.zCheck size={14} strokeWidth={2.5} />,
  [ACTIVE]: (
    <>
      <span className='absolute inset-0.5 rounded-full bg-current opacity-30 [animation-duration:2s] motion-safe:animate-ping motion-reduce:hidden' />
      <span className='size-2.5 rounded-full bg-current' />
    </>
  ),
  [FAILED]: <Icons.close size={14} strokeWidth={2.5} />
};

interface StepMarkerProps {
  state: WithdrawalStepState;
  // Nothing moves until an admin or the queue lets it through
  waiting: boolean;
}

function StepMarker({ state, waiting }: StepMarkerProps) {
  const ref = usePop<HTMLSpanElement>(state);
  return (
    <span
      ref={ref}
      aria-hidden='true'
      className={cn(
        'relative inline-flex size-7 shrink-0 items-center justify-center rounded-full',
        MARKER_CLASS[state],
        state === ACTIVE && (waiting ? 'text-z-warn' : 'text-z-info')
      )}
    >
      {MARKER_ICON[state]}
    </span>
  );
}

// Fills up once its step is over; runs down on phones and across on wider screens
function StepLine({ state }: { state: WithdrawalStepState }) {
  return (
    <span
      aria-hidden='true'
      className='bg-z-line h-0.5 flex-1 overflow-hidden rounded-full max-[700px]:min-h-4 max-[700px]:w-0.5'
    >
      <span
        className={cn(
          'block size-full origin-top-left transition-transform duration-500 ease-out motion-reduce:transition-none',
          LINE_CLASS[state]
        )}
      />
    </span>
  );
}

interface WithdrawalStepperProps {
  withdrawal: RunningWithdrawal;
  requiredConfirmations?: number;
}

export function WithdrawalStepper({ withdrawal, requiredConfirmations }: WithdrawalStepperProps) {
  const t = useTranslations('walletCenter.running.steps');
  const { steps, awaitingApproval, underReview, queue } = withdrawal;
  const waiting = awaitingApproval || underReview || queue !== undefined;

  return (
    <ol className='m-0 flex list-none flex-wrap gap-y-3 p-0 max-[700px]:flex-col max-[700px]:gap-y-1'>
      {steps.map((step, index) => {
        const refunding = step.key === WithdrawalStepKey.REFUND && step.state === ACTIVE;
        return (
          <li
            key={step.key}
            className='flex min-w-[150px] flex-1 flex-col gap-2 max-[700px]:flex-none max-[700px]:flex-row max-[700px]:gap-3'
            aria-current={step.state === ACTIVE ? 'step' : undefined}
          >
            <div className='flex items-center gap-2 pr-2 max-[700px]:flex-col max-[700px]:gap-1 max-[700px]:pr-0'>
              <StepMarker state={step.state} waiting={waiting} />
              {index < steps.length - 1 && <StepLine state={step.state} />}
            </div>
            <div className='min-w-0 pr-3 max-[700px]:pr-0 max-[700px]:pb-2'>
              <div
                className={cn(
                  'text-[13px] font-semibold',
                  step.state === PENDING && 'text-z-muted'
                )}
              >
                {t(refunding ? 'refunding' : step.key)}
              </div>
              <div className='text-z-muted text-[11px]'>
                <WithdrawalStepHint
                  step={step}
                  withdrawal={withdrawal}
                  requiredConfirmations={requiredConfirmations}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
