'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { ZButton, ZCard, ZCardBody, ZCardHeader, ZPill } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';

import { DEFAULT_MASKED_EMAIL, DEFAULT_WALLET_ID, WITHDRAW_MESSAGES } from '../constants';
import { useWithdrawForm } from '../use-withdraw-form';
import type { PayoutWallet, WithdrawConfig, WithdrawLock } from '../types';
import { PayoutWalletRow } from './payout-wallet-row';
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
}

export function WithdrawForm({
  available,
  config,
  payoutWallet,
  maskedEmail,
  tenantId,
  tenantUserId,
  lock
}: WithdrawFormProps) {
  const t = useTranslations('walletCenter.form');
  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);
  const state = useWithdrawForm({ available, config, payoutWallet, tenantId, tenantUserId, lock });
  const { currentWallet, locked, error } = state;

  function submitLabel(): string {
    if (state.isPending) return WITHDRAW_MESSAGES.SUBMITTING;
    if (locked) return t('submitLocked');
    return t('submit', { amount: formatAmount(state.amount) });
  }

  return (
    <ZCard span={4} aria-label={t('ariaLabel')} className='row-span-2'>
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
          onChange={state.onChange}
          onBlur={state.onBlur}
          onPreset={state.onPreset}
          onMax={state.onMax}
        />
        <PayoutWalletRow wallet={currentWallet} onChangeClick={() => setWalletDialogOpen(true)} />
        <WithdrawSummary
          amount={state.amount}
          networkFee={config.networkFee}
          receive={state.receive}
          after={state.after}
        />
        {lock && <WithdrawLockNote lock={lock} available={available} />}
        <ZButton
          variant='primary'
          size='lg'
          className='w-full'
          disabled={locked || error !== null || state.isPending}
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
      <ChangeWalletDialog
        open={walletDialogOpen}
        onOpenChange={setWalletDialogOpen}
        currentAddress={currentWallet?.address ?? null}
        maskedEmail={maskedEmail || DEFAULT_MASKED_EMAIL}
        onVerified={(newAddress) => {
          state.setActiveWallet({
            id: currentWallet?.id ?? DEFAULT_WALLET_ID,
            address: newAddress,
            verified: true
          });
          toast.success(WITHDRAW_MESSAGES.WALLET_UPDATED);
        }}
      />
    </ZCard>
  );
}
