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
import { formatLimit } from '../format';
import { useWithdrawForm } from '../use-withdraw-form';
import { LimitsState, type PayoutWallet, type WithdrawConfig, type WithdrawLock } from '../types';
import { WithdrawAmountField } from './withdraw-amount-field';
import { WithdrawLockNote } from './withdraw-lock-note';
import { WithdrawProcessingNote } from './withdraw-processing-note';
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
  limitsState?: LimitsState;
  onRetryLimits?: () => void;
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
  limitsState = LimitsState.READY,
  onRetryLimits,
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

  const hasWarning = state.needsApproval || limitsState === LimitsState.FAILED;
  const approvalNoteId = hasWarning ? 'withdraw-approval' : undefined;
  const describedBy = locked ? 'withdraw-lock' : approvalNoteId;

  const limitHint =
    config.maxAmount !== undefined
      ? t('limitHint', {
          min: formatLimit(config.minAmount),
          max: formatLimit(config.maxAmount)
        })
      : t('minHint', { min: formatLimit(config.minAmount) });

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
          disabled={locked || !state.canSubmit || state.isPending}
          aria-describedby={describedBy}
          onClick={() => state.form.handleSubmit()}
        >
          {submitLabel()}
        </ZButton>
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
