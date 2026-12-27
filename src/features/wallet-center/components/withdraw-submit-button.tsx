'use client';

import { useTranslations } from 'next-intl';

import { ZButton } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';

import { WITHDRAW_MESSAGES } from '../constants';
import { LimitsState } from '../types';
import type { WithdrawFormState } from '../use-withdraw-form';

interface WithdrawSubmitButtonProps {
  state: WithdrawFormState;
  limitsState: LimitsState;
}

export function WithdrawSubmitButton({ state, limitsState }: WithdrawSubmitButtonProps) {
  const t = useTranslations('walletCenter.form');
  const { locked } = state;

  function submitLabel(): string {
    if (state.isPending) return WITHDRAW_MESSAGES.SUBMITTING;
    if (locked) return t('submitLocked');
    if (state.amount <= 0) return t('submitEmpty');
    return t('submit', { amount: formatAmount(state.amount) });
  }

  const hasWarning = state.needsApproval || limitsState === LimitsState.FAILED;
  const approvalNoteId = hasWarning ? 'withdraw-approval' : undefined;

  return (
    <ZButton
      variant='primary'
      size='lg'
      className='w-full'
      disabled={locked || !state.canSubmit || state.isPending}
      aria-describedby={locked ? 'withdraw-lock' : approvalNoteId}
      onClick={() => state.form.handleSubmit()}
    >
      {submitLabel()}
    </ZButton>
  );
}
