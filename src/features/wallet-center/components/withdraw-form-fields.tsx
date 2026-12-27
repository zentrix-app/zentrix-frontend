'use client';

import { useTranslations } from 'next-intl';

import { ZButton } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';

import { WITHDRAW_MESSAGES } from '../constants';
import { formatLimit } from '../format';
import { LimitsState, type PayoutWallet, type WithdrawConfig } from '../types';
import type { useWithdrawForm } from '../use-withdraw-form';
import { WithdrawAmountField } from './withdraw-amount-field';
import { WithdrawProcessingNote } from './withdraw-processing-note';
import { WithdrawSummary } from './withdraw-summary';

export interface WithdrawFormFieldsProps {
  state: ReturnType<typeof useWithdrawForm>;
  config: WithdrawConfig;
  limitsState: LimitsState;
  onRetryLimits?: () => void;
  payoutWallet: PayoutWallet | null;
}

/** Everything inside the withdraw card or dialog; its ids allow one instance on the page. */
export function WithdrawFormFields({
  state,
  config,
  limitsState,
  onRetryLimits,
  payoutWallet
}: WithdrawFormFieldsProps) {
  const t = useTranslations('walletCenter.form');

  function submitLabel(): string {
    if (state.isPending) return WITHDRAW_MESSAGES.SUBMITTING;
    if (state.amount <= 0) return t('submitEmpty');
    return t('submit', { amount: formatAmount(state.amount) });
  }

  const hasWarning = state.needsApproval || limitsState === LimitsState.FAILED;

  const limitHint =
    config.maxAmount !== undefined
      ? t('limitHint', {
          min: formatLimit(config.minAmount),
          max: formatLimit(config.maxAmount)
        })
      : t('minHint', { min: formatLimit(config.minAmount) });

  return (
    <>
      <WithdrawAmountField
        raw={state.raw}
        error={state.error}
        hint={limitHint}
        onChange={state.onChange}
        onBlur={state.onBlur}
        onPreset={state.onPreset}
        onMax={state.onMax}
      />
      <WithdrawSummary
        address={payoutWallet?.address}
        networkFee={config.networkFee}
        receive={state.receive}
      />
      <WithdrawProcessingNote
        config={config}
        limitsState={limitsState}
        needsApproval={state.needsApproval}
        onRetryLimits={onRetryLimits}
      />
      <ZButton
        variant='primary'
        size='lg'
        className='w-full'
        disabled={!state.canSubmit || state.isPending}
        aria-describedby={hasWarning ? 'withdraw-approval' : undefined}
        onClick={() => state.form.handleSubmit()}
      >
        {submitLabel()}
      </ZButton>
    </>
  );
}
