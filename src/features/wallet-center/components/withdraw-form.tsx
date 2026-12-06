'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import {
  ZButton,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZPill,
  type ZSpan
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';

import { UNKNOWN_VALUE, WITHDRAW_MESSAGES } from '../constants';
import { useWithdrawForm } from '../use-withdraw-form';
import type { PayoutWallet, WithdrawConfig, WithdrawLock } from '../types';
import { WithdrawAmountField } from './withdraw-amount-field';
import { WithdrawLockNote } from './withdraw-lock-note';
import { WithdrawSummary } from './withdraw-summary';

const ChangeWalletDialog = dynamic(
  () =>
    import('@/features/settings-center/components/change-wallet-dialog').then(
      (mod) => mod.ChangeWalletDialog
    ),
  { ssr: false }
);

interface WithdrawFormProps {
  available: number;
  config: WithdrawConfig;
  payoutWallet: PayoutWallet | null;
  maskedEmail?: string;
  tenantId?: string;
  tenantUserId?: string;
  // Set when withdrawing is not possible yet; the whole form is disabled
  lock: WithdrawLock | null;
  initialAmount?: number;
  onOpenWalletDialog?: () => void;
  span?: ZSpan;
}

export function WithdrawForm({
  available,
  config,
  payoutWallet,
  maskedEmail,
  tenantId,
  tenantUserId,
  lock,
  initialAmount,
  onOpenWalletDialog,
  span = 5
}: WithdrawFormProps) {
  const t = useTranslations('walletCenter.form');
  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);
  const openWalletDialog = onOpenWalletDialog ?? (() => setWalletDialogOpen(true));
  const state = useWithdrawForm({
    available,
    config,
    payoutWallet,
    tenantId,
    tenantUserId,
    lock,
    initialAmount
  });
  const { locked, error } = state;

  function submitLabel(): string {
    if (state.isPending) return WITHDRAW_MESSAGES.SUBMITTING;
    if (locked) return t('submitLocked');
    if (state.amount <= 0) return t('submitEmpty');
    return t('submit', { amount: formatAmount(state.amount) });
  }

  const limitHint =
    config.maxAmount !== undefined
      ? t('limitHint', {
          min: formatAmount(config.minAmount, 0),
          max: formatAmount(config.maxAmount, 0)
        })
      : t('minHint', { min: formatAmount(config.minAmount, 0) });

  return (
    <ZCard span={span} aria-label={t('ariaLabel')}>
      <ZCardHeader
        title={t('title')}
        action={
          payoutWallet?.verified ? (
            <ZPill tone='up'>
              <Icons.zShieldCheck size={13} strokeWidth={2.2} /> {t('verified')}
            </ZPill>
          ) : null
        }
      />
      <ZCardBody className='gap-[18px]'>
        <WithdrawAmountField
          raw={state.raw}
          error={error}
          locked={locked}
          hint={limitHint}
          onChange={state.onChange}
          onBlur={state.onBlur}
          onPreset={state.onPreset}
          onMax={state.onMax}
        />
        <WithdrawSummary
          networkFee={config.networkFee}
          receive={state.receive}
          after={state.after}
        />
        {lock && (
          <WithdrawLockNote
            lock={lock}
            available={available}
            onOpenWalletDialog={openWalletDialog}
          />
        )}
        <ZButton
          variant='primary'
          size='lg'
          className='w-full'
          disabled={locked || !state.canSubmit || state.isPending}
          aria-describedby={locked ? 'withdraw-lock' : undefined}
          onClick={() => state.form.handleSubmit()}
        >
          {submitLabel()}
        </ZButton>
        <div className='text-z-muted flex items-start gap-2 text-[11px]'>
          <Icons.zInfo size={14} className='shrink-0' />
          <span>{t('note')}</span>
        </div>
      </ZCardBody>
      {!onOpenWalletDialog && (
        <ChangeWalletDialog
          open={walletDialogOpen}
          onOpenChange={setWalletDialogOpen}
          currentAddress={payoutWallet?.address ?? null}
          maskedEmail={maskedEmail || UNKNOWN_VALUE}
          // Wallet queries are invalidated on verify, so the ACTIVE wallet arrives from the API
          onVerified={() => toast.success(WITHDRAW_MESSAGES.WALLET_UPDATED)}
        />
      )}
    </ZCard>
  );
}
