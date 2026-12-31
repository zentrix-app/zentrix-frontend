'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useStore } from '@tanstack/react-form';

import { useAppForm } from '@/components/ui/tanstack-form';
import { useActionErrorText } from '@/hooks/use-action-error-text';
import { truncateHex } from '@/lib/format-address';
import { formatAmount } from '@/lib/format-number';

import { WITHDRAW_AMOUNT_DECIMALS } from './constants';
import {
  formatInputAmount,
  formatLimit,
  maxWithdrawable,
  needsApproval,
  parseAmount,
  presetAmount
} from './format';
import { useCreateWithdrawal } from './queries';
import { WithdrawAmountErrorEnum, fractionDigits, withdrawAmountError } from './schema';
import type { PayoutWallet, WithdrawConfig, WithdrawLock } from './types';
import { createWithdrawAttemptKey } from './withdraw-attempt-key';
import { isWithdrawOutcomeUnknown, mapWithdrawRequestError } from './withdraw-errors';
import { submitWithdrawAttempt, WithdrawOutcomeEnum } from './withdraw-submission';

interface UseWithdrawFormParams {
  available: number;
  // Null until the backend's limits arrive
  config: WithdrawConfig | null;
  payoutWallet: PayoutWallet | null;
  tenantId?: string;
  tenantUserId?: string;
  lock: WithdrawLock | null;
  initialAmount?: number;
  // A new request was accepted; not called when an old one turns out refunded
  onCreated?: () => void;
}

export type WithdrawFormState = ReturnType<typeof useWithdrawForm>;

export function useWithdrawForm({
  available,
  config,
  payoutWallet,
  tenantId,
  tenantUserId,
  lock,
  initialAmount,
  onCreated
}: UseWithdrawFormParams) {
  const t = useTranslations('walletCenter.form');
  const actionErrorText = useActionErrorText();
  const createWithdrawal = useCreateWithdrawal();
  const locked = lock !== null;
  const attemptKey = React.useState(createWithdrawAttemptKey)[0];
  const [touched, setTouched] = React.useState(initialAmount !== undefined);
  const limits = { min: config?.minAmount ?? 0, max: config?.maxAmount, available };
  const withdrawableMax = maxWithdrawable(available, config?.maxAmount);

  const form = useAppForm({
    defaultValues: {
      raw: initialAmount !== undefined && !locked ? formatAmount(initialAmount) : ''
    },
    onSubmit: async ({ value }) => {
      setTouched(true);
      const requested = parseAmount(value.raw);
      if (!config || locked || withdrawAmountError(value.raw, limits) !== null) return;
      if (!payoutWallet?.id || !tenantId || !tenantUserId) {
        toast.error(t('lock.noWallet'));
        return;
      }
      try {
        const outcome = await submitWithdrawAttempt({
          amount: requested,
          walletId: payoutWallet.id,
          attemptKey,
          create: (idempotencyKey) =>
            createWithdrawal.mutateAsync({
              tenantId,
              tenantUserId,
              payoutWalletId: payoutWallet.id,
              userWalletId: payoutWallet.id,
              amount: requested,
              walletAddress: payoutWallet.address,
              idempotencyKey
            })
        });
        if (outcome === WithdrawOutcomeEnum.REFUNDED) {
          // The amount stays filled in so the user can send a new request
          toast.error(t('toastRefunded'), { description: t('toastRefundedDescription') });
          return;
        }
        toast.success(t('toastSuccess', { amount: formatAmount(requested) }), {
          description:
            outcome === WithdrawOutcomeEnum.AWAITING_APPROVAL
              ? t('toastApproval')
              : t('toastDescription', {
                  receive: formatAmount(Math.max(0, requested - config.networkFee)),
                  wallet: truncateHex(payoutWallet.address)
                })
        });
        setTouched(false);
        form.setFieldValue('raw', '');
        onCreated?.();
      } catch (err: unknown) {
        const known = mapWithdrawRequestError(err);
        if (known) {
          toast.error(t(known.key, known.values));
        } else if (isWithdrawOutcomeUnknown(err)) {
          toast.error(t('toastUnconfirmed'), { description: t('toastUnconfirmedDescription') });
        } else {
          toast.error(t('toastFailed'), { description: actionErrorText(err) });
        }
      }
    }
  });

  const raw = useStore(form.store, (s) => s.values.raw);
  const parsed = parseAmount(raw);
  const amount = Number.isNaN(parsed) ? 0 : parsed;

  // A locked form shows its reason instead of field errors; untouched empty inputs stay clean
  const rawError = locked ? null : withdrawAmountError(raw, limits);
  const visibleError = rawError === WithdrawAmountErrorEnum.EMPTY && !touched ? null : rawError;
  const errorMessages: Record<WithdrawAmountErrorEnum, () => string> = {
    [WithdrawAmountErrorEnum.EMPTY]: () => t('errorEmpty'),
    [WithdrawAmountErrorEnum.PRECISION]: () =>
      t('errorPrecision', { decimals: WITHDRAW_AMOUNT_DECIMALS }),
    [WithdrawAmountErrorEnum.MIN]: () => t('errorMin', { min: formatLimit(limits.min) }),
    [WithdrawAmountErrorEnum.LIMIT]: () =>
      t('errorLimit', { max: formatLimit(limits.max ?? available) }),
    [WithdrawAmountErrorEnum.AVAILABLE]: () => t('errorMax', { available: formatAmount(available) })
  };

  return {
    form,
    raw,
    amount,
    // Null while the fee is unknown
    receive: config && (amount > 0 ? Math.max(0, amount - config.networkFee) : 0),
    after: available - amount,
    error: visibleError ? errorMessages[visibleError]() : null,
    canSubmit: config !== null && !locked && rawError === null,
    needsApproval: config !== null && !locked && rawError === null && needsApproval(amount, config),
    locked,
    isPending: createWithdrawal.isPending,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setTouched(true);
      form.setFieldValue('raw', e.target.value.replace(/[^\d.,]/g, ''));
    },
    // Reformat without rounding; over-precise input stays as typed so the error shows
    onBlur: () => {
      if (raw) setTouched(true);
      const tooPrecise = fractionDigits(raw.replace(/,/g, '').trim()) > WITHDRAW_AMOUNT_DECIMALS;
      if (!Number.isNaN(parsed) && !tooPrecise)
        form.setFieldValue('raw', formatInputAmount(parsed));
    },
    onPreset: (percent: number) => {
      setTouched(true);
      form.setFieldValue('raw', formatAmount(presetAmount(withdrawableMax, percent)));
    },
    onMax: () => {
      setTouched(true);
      form.setFieldValue('raw', formatInputAmount(withdrawableMax));
    }
  };
}
