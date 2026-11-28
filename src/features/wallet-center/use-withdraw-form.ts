'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { useStore } from '@tanstack/react-form';

import { useAppForm } from '@/components/ui/tanstack-form';
import { truncateHex } from '@/lib/format-address';
import { formatAmount } from '@/lib/format-number';

import { DEFAULT_WITHDRAW_AMOUNT, WITHDRAW_MESSAGES } from './constants';
import { parseAmount, presetAmount } from './format';
import { useCreateWithdrawal } from './queries';
import type { PayoutWallet, WithdrawConfig, WithdrawLock } from './types';

interface UseWithdrawFormParams {
  available: number;
  config: WithdrawConfig;
  payoutWallet: PayoutWallet | null;
  tenantId?: string;
  tenantUserId?: string;
  lock: WithdrawLock | null;
}

export function useWithdrawForm({
  available,
  config,
  payoutWallet,
  tenantId,
  tenantUserId,
  lock
}: UseWithdrawFormParams) {
  const t = useTranslations('walletCenter.form');
  const createWithdrawal = useCreateWithdrawal();
  const locked = lock !== null;

  const [activeWallet, setActiveWallet] = React.useState<PayoutWallet | null>(payoutWallet);
  React.useEffect(() => {
    setActiveWallet(payoutWallet);
  }, [payoutWallet]);
  const currentWallet = activeWallet ?? payoutWallet;

  const form = useAppForm({
    defaultValues: { raw: formatAmount(lock ? 0 : DEFAULT_WITHDRAW_AMOUNT) },
    onSubmit: async ({ value }) => {
      const requested = parseAmount(value.raw);
      if (
        locked ||
        Number.isNaN(requested) ||
        requested < config.minAmount ||
        requested > available
      )
        return;
      if (!currentWallet?.address) {
        toast.error(WITHDRAW_MESSAGES.WALLET_REQUIRED);
        return;
      }
      try {
        await createWithdrawal.mutateAsync({
          tenantId,
          tenantUserId,
          payoutWalletId: currentWallet.id,
          userWalletId: currentWallet.id,
          amount: requested,
          walletAddress: currentWallet.address
        });
        toast.success(t('toastSuccess', { amount: formatAmount(requested) }), {
          description: t('toastDescription', {
            receive: formatAmount(Math.max(0, requested - config.networkFee)),
            wallet: truncateHex(currentWallet.address)
          })
        });
        form.setFieldValue('raw', '0');
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : WITHDRAW_MESSAGES.CREATE_FAILED);
      }
    }
  });

  const raw = useStore(form.store, (s) => s.values.raw);
  const parsed = parseAmount(raw);
  const amount = Number.isNaN(parsed) ? 0 : parsed;

  // A locked form shows its reason instead of field errors
  let error: string | null = null;
  if (!locked) {
    if (Number.isNaN(parsed) || parsed === 0) error = t('errorEmpty');
    else if (parsed < config.minAmount)
      error = t('errorMin', { min: formatAmount(config.minAmount, 0) });
    else if (parsed > available) error = t('errorMax', { available: formatAmount(available) });
  }

  return {
    form,
    raw,
    amount,
    receive: Math.max(0, amount - config.networkFee),
    after: available - amount,
    error,
    locked,
    currentWallet,
    setActiveWallet,
    isPending: createWithdrawal.isPending,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      form.setFieldValue('raw', e.target.value.replace(/[^\d.,]/g, '')),
    onBlur: () => {
      if (!Number.isNaN(parsed)) form.setFieldValue('raw', formatAmount(parsed));
    },
    onPreset: (percent: number) =>
      form.setFieldValue('raw', formatAmount(presetAmount(available, percent))),
    onMax: () => form.setFieldValue('raw', formatAmount(available))
  };
}
