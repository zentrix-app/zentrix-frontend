'use client';

import { useTranslations } from 'next-intl';

import { formatLimit } from '../format';
import type { LimitsState, PayoutWallet, WithdrawConfig } from '../types';
import type { WithdrawFormState } from '../use-withdraw-form';
import { WithdrawAmountField } from './withdraw-amount-field';
import { WithdrawProcessingNote } from './withdraw-processing-note';
import { WithdrawSummary } from './withdraw-summary';

export interface WithdrawFormFieldsProps {
  state: WithdrawFormState;
  config: WithdrawConfig;
  limitsState: LimitsState;
  onRetryLimits?: () => void;
  payoutWallet: PayoutWallet | null;
}

/** The withdraw card or dialog without its submit button; its ids allow one instance on the page. */
export function WithdrawFormFields({
  state,
  config,
  limitsState,
  onRetryLimits,
  payoutWallet
}: WithdrawFormFieldsProps) {
  const t = useTranslations('walletCenter.form');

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
    </>
  );
}
