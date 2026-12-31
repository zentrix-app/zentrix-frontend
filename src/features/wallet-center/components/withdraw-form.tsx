'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZPill, type ZSpan } from '@/components/zentrix/primitives';

import { UNKNOWN_VALUE } from '../constants';
import { LimitsState, type PayoutWallet, type WithdrawConfig, type WithdrawLock } from '../types';
import { useWithdrawForm } from '../use-withdraw-form';
import { WithdrawFormFields } from './withdraw-form-fields';
import { WithdrawPhoneDialog } from './withdraw-phone-dialog';
import { WithdrawSubmitButton } from './withdraw-submit-button';

const ChangeWalletDialog = dynamic(
  () => import('./change-wallet-dialog').then((mod) => mod.ChangeWalletDialog),
  { ssr: false }
);

interface WithdrawFormProps {
  available: number;
  config: WithdrawConfig | null;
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
  // Phones show the form in a full-screen dialog instead of the card
  phoneOpen?: boolean;
  onPhoneOpenChange?: (open: boolean) => void;
  span?: ZSpan;
}

/**
 * Keep it mounted while the phone dialog is closed: it holds the typed amount and the key
 * that stops a retry after a lost answer from paying twice.
 */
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
  phoneOpen = false,
  onPhoneOpenChange,
  span = 5
}: WithdrawFormProps) {
  const t = useTranslations('walletCenter.form');
  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);
  const state = useWithdrawForm({
    available,
    config,
    payoutWallet,
    tenantId,
    tenantUserId,
    lock,
    initialAmount,
    onCreated: () => onPhoneOpenChange?.(false)
  });

  function openWalletDialog(): void {
    onPhoneOpenChange?.(false);
    if (onOpenWalletDialog) onOpenWalletDialog();
    else setWalletDialogOpen(true);
  }

  const fields = (
    <WithdrawFormFields
      state={state}
      available={available}
      config={config}
      limitsState={limitsState}
      onRetryLimits={onRetryLimits}
      payoutWallet={payoutWallet}
      lock={lock}
      onOpenWalletDialog={openWalletDialog}
    />
  );
  const submit = <WithdrawSubmitButton state={state} limitsState={limitsState} />;

  return (
    <>
      {!phoneOpen && (
        <ZCard span={span} aria-label={t('ariaLabel')} className='max-[700px]:hidden'>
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
            {fields}
            {submit}
          </ZCardBody>
        </ZCard>
      )}
      <WithdrawPhoneDialog
        open={phoneOpen}
        onOpenChange={onPhoneOpenChange}
        receive={state.receive}
        needsApproval={state.needsApproval}
        submit={submit}
      >
        {fields}
      </WithdrawPhoneDialog>
      {!onOpenWalletDialog && (
        <ChangeWalletDialog
          open={walletDialogOpen}
          onOpenChange={setWalletDialogOpen}
          currentAddress={payoutWallet?.address ?? null}
          maskedEmail={maskedEmail || UNKNOWN_VALUE}
        />
      )}
    </>
  );
}
