'use client';

import { useTranslations } from 'next-intl';

import { formatLimit } from '../format';
import type { LimitsState, PayoutWallet, WithdrawConfig, WithdrawLock } from '../types';
import type { WithdrawFormState } from '../use-withdraw-form';
import { WithdrawAmountField } from './withdraw-amount-field';
import { WithdrawLockNote } from './withdraw-lock-note';
import { WithdrawProcessingNote } from './withdraw-processing-note';
import { WithdrawSummary } from './withdraw-summary';

export interface WithdrawFormFieldsProps {
  state: WithdrawFormState;
  available: number;
  config: WithdrawConfig | null;
  limitsState: LimitsState;
  onRetryLimits?: () => void;
  payoutWallet: PayoutWallet | null;
  lock: WithdrawLock | null;
  onOpenWalletDialog: () => void;
}

/** The withdraw card or dialog without its submit button; its ids allow one instance on the page. */
export function WithdrawFormFields({
  state,
  available,
  config,
  limitsState,
  onRetryLimits,
  payoutWallet,
  lock,
  onOpenWalletDialog
}: WithdrawFormFieldsProps) {
  const t = useTranslations('walletCenter.form');
  const { locked, error } = state;

  function limitHint(): string | undefined {
    if (!config) return undefined;
    const min = formatLimit(config.minAmount);
    return config.maxAmount === undefined
      ? t('minHint', { min })
      : t('limitHint', { min, max: formatLimit(config.maxAmount) });
  }

  return (
    <>
      <WithdrawAmountField
        raw={state.raw}
        error={error}
        locked={locked}
        hint={limitHint()}
        onChange={state.onChange}
        onBlur={state.onBlur}
        onPreset={state.onPreset}
        onMax={state.onMax}
      />
      <WithdrawSummary
        address={payoutWallet?.address}
        networkFee={config?.networkFee ?? null}
        receive={state.receive}
        after={state.after}
      />
      {lock && (
        <WithdrawLockNote
          lock={lock}
          available={available}
          usableAt={payoutWallet?.usableAt}
          onOpenWalletDialog={onOpenWalletDialog}
        />
      )}
      <WithdrawProcessingNote
        config={config}
        limitsState={limitsState}
        needsApproval={state.needsApproval}
        onRetryLimits={onRetryLimits}
      />
    </>
  );
}
