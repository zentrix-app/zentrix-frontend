'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useStore } from '@tanstack/react-form';

import { useAppForm } from '@/components/ui/tanstack-form';
import { truncateHex } from '@/lib/format-address';
import { formatAmount } from '@/lib/format-number';

import { WITHDRAW_AMOUNT_DECIMALS, WITHDRAW_MESSAGES } from './constants';
import { formatInputAmount, maxWithdrawable, parseAmount, presetAmount } from './format';
import { useCreateWithdrawal } from './queries';
import { WithdrawAmountErrorEnum, fractionDigits, withdrawAmountError } from './schema';
import type { PayoutWallet, WithdrawConfig, WithdrawLock } from './types';
import { createWithdrawAttemptKey } from './withdraw-attempt-key';
import { mapWithdrawRequestError } from './withdraw-errors';

interface UseWithdrawFormParams {
  available: number;
  config: WithdrawConfig;
  payoutWallet: PayoutWallet | null;
  tenantId?: string;
  tenantUserId?: string;
  lock: WithdrawLock | null;
  initialAmount?: number;
}

export function useWithdrawForm({
  available,
  config,
  payoutWallet,
  tenantId,
  tenantUserId,
  lock,
  initialAmount
}: UseWithdrawFormParams) {
  const t = useTranslations('walletCenter.form');
  const createWithdrawal = useCreateWithdrawal();
  const locked = lock !== null;
  const attemptKey = React.useState(createWithdrawAttemptKey)[0];
  const [touched, setTouched] = React.useState(initialAmount !== undefined);
  const limits = { min: config.minAmount, max: config.maxAmount, available };
  const withdrawableMax = maxWithdrawable(available, config.maxAmount);

  const form = useAppForm({
    defaultValues: {
      raw: initialAmount !== undefined && !locked ? formatAmount(initialAmount) : ''
    },
    onSubmit: async ({ value }) => {
      setTouched(true);
      const requested = parseAmount(value.raw);
      if (locked || withdrawAmountError(value.raw, limits) !== null) return;
      if (!payoutWallet?.id || !tenantId || !tenantUserId) {
        toast.error(WITHDRAW_MESSAGES.WALLET_REQUIRED);
        return;
      }
      // Reused on retry after an unknown-outcome error so the backend dedupes it
      const idempotencyKey = attemptKey.keyFor(requested, payoutWallet.id);
      try {
        await createWithdrawal.mutateAsync({
          tenantId,
          tenantUserId,
          payoutWalletId: payoutWallet.id,
          userWalletId: payoutWallet.id,
          amount: requested,
          walletAddress: payoutWallet.address,
          idempotencyKey
        });
        attemptKey.reset();
        toast.success(t('toastSuccess', { amount: formatAmount(requested) }), {
          description: t('toastDescription', {
            receive: formatAmount(Math.max(0, requested - config.networkFee)),
            wallet: truncateHex(payoutWallet.address)
          })
        });
        setTouched(false);
        form.setFieldValue('raw', '');
      } catch (err: unknown) {
        const known = mapWithdrawRequestError(err);
        const fallback = err instanceof Error ? err.message : WITHDRAW_MESSAGES.CREATE_FAILED;
        toast.error(known ? t(known.key, known.values) : fallback);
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
    [WithdrawAmountErrorEnum.MIN]: () => t('errorMin', { min: formatAmount(config.minAmount, 0) }),
    [WithdrawAmountErrorEnum.LIMIT]: () =>
      t('errorLimit', { max: formatAmount(config.maxAmount ?? available, 0) }),
    [WithdrawAmountErrorEnum.AVAILABLE]: () => t('errorMax', { available: formatAmount(available) })
  };

  return {
    form,
    raw,
    amount,
    receive: amount > 0 ? Math.max(0, amount - config.networkFee) : 0,
    after: available - amount,
    error: visibleError ? errorMessages[visibleError]() : null,
    canSubmit: !locked && rawError === null,
    locked,
    isPending: createWithdrawal.isPending,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setTouched(true);
      form.setFieldValue('raw', e.target.value.replace(/[^\d.,]/g, ''));
    },
    // Reformat without rounding; over-precise input stays as typed so the error shows
    onBlur: () => {
      setTouched(true);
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
