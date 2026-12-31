'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZGrid } from '@/components/zentrix/primitives';
import { useIsBelow } from '@/hooks/use-is-below';
import { LedgerSection } from './ledger-section';
import { maskEmail } from '../format';
import { incomeKindOfPersona } from '../ledger-mappers';
import type { ViewPersona } from '@/lib/view-persona';

import { UNKNOWN_VALUE, WITHDRAW_AMOUNT_ID } from '../constants';
import { toLimitsState } from '../mappers';
import { useWalletCenter } from '../use-wallet-center';
import { BalanceCard } from './balance-card';
import { NegativeBalanceAlert } from './negative-balance-alert';
import { PhoneWithdrawAction } from './phone-withdraw-action';
import { RunningWithdrawal } from './running-withdrawal';
import { WalletActivity } from './wallet-activity';
import { WalletLoadError } from './wallet-load-error';
import { BalanceCardSkeleton, WithdrawalHistorySkeleton } from './wallet-skeletons';
import { WithdrawForm } from './withdraw-form';
import { WithdrawalHistory } from './withdrawal-history';

const ChangeWalletDialog = dynamic(
  () => import('./change-wallet-dialog').then((mod) => mod.ChangeWalletDialog),
  { ssr: false }
);

// The withdraw form is a dialog below this width
const FORM_CARD_MIN_WIDTH = 701;

interface WalletViewProps {
  persona: ViewPersona;
}

export function WalletView({ persona }: WalletViewProps) {
  const t = useTranslations('walletCenter.page');
  const wallet = useWalletCenter(persona);
  const { user, balances, payoutWallet, balanceQuery, limitsQuery, historyQuery } = wallet;
  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);
  const [phoneWithdrawOpen, setPhoneWithdrawOpen] = React.useState(false);
  const maskedEmail = user?.email ? maskEmail(user.email) : UNKNOWN_VALUE;
  const isPhone = useIsBelow(FORM_CARD_MIN_WIDTH);

  function openWithdrawForm(): void {
    if (isPhone) setPhoneWithdrawOpen(true);
    else document.getElementById(WITHDRAW_AMOUNT_ID)?.focus();
  }

  return (
    <PageContainer pageEyebrow={t('eyebrow')} pageTitle={t('title')}>
      <ZGrid>
        {balanceQuery.isError ? (
          <WalletLoadError span={7} onRetry={() => balanceQuery.refetch()} />
        ) : wallet.balanceLoading ? (
          <BalanceCardSkeleton span={7} />
        ) : (
          <BalanceCard
            balances={balances}
            payoutWallet={payoutWallet}
            wallets={wallet.walletsQuery.data}
            tenantId={user?.tenantId}
            tenantUserId={user?.tenantUserId}
            onAddWallet={() => setWalletDialogOpen(true)}
            action={
              <PhoneWithdrawAction
                available={balances.available}
                lock={wallet.lock}
                loading={balanceQuery.isPending || wallet.walletsQuery.isPending}
                usableAt={payoutWallet?.usableAt}
                onWithdraw={() => setPhoneWithdrawOpen(true)}
                onOpenWalletDialog={() => setWalletDialogOpen(true)}
              />
            }
            span={7}
          />
        )}
        <WithdrawForm
          available={balances.available}
          config={limitsQuery.data ?? null}
          limitsState={toLimitsState(limitsQuery)}
          onRetryLimits={() => void limitsQuery.refetch()}
          payoutWallet={payoutWallet}
          maskedEmail={maskedEmail}
          tenantId={user?.tenantId}
          tenantUserId={user?.tenantUserId}
          lock={wallet.lock}
          onOpenWalletDialog={() => setWalletDialogOpen(true)}
          phoneOpen={phoneWithdrawOpen}
          onPhoneOpenChange={setPhoneWithdrawOpen}
          span={5}
        />
        {balances.available < 0 && (
          <div className='col-span-12'>
            <NegativeBalanceAlert balance={balances.available} clawback={null} />
          </div>
        )}
        {wallet.running.length > 0 && (
          <ZCard span={12}>
            <ZCardBody className='gap-4 p-5 max-[700px]:gap-3 max-[700px]:p-3'>
              {wallet.running.map((withdrawal, index) => (
                <RunningWithdrawal
                  key={withdrawal.id || index}
                  withdrawal={withdrawal}
                  requiredConfirmations={limitsQuery.data?.requiredConfirmations}
                  onRetry={wallet.lock === null ? openWithdrawForm : undefined}
                  onDismiss={() => wallet.dismissWithdrawal(withdrawal.id)}
                />
              ))}
            </ZCardBody>
          </ZCard>
        )}
        <WalletActivity
          history={
            historyQuery.isError ? (
              <WalletLoadError span={12} onRetry={() => historyQuery.refetch()} />
            ) : wallet.historyLoading ? (
              <WithdrawalHistorySkeleton span={12} />
            ) : (
              <WithdrawalHistory
                rows={wallet.history}
                pagination={historyQuery.data?.pagination}
                onPageChange={wallet.setHistoryPage}
                span={12}
              />
            )
          }
          ledger={<LedgerSection incomeKind={incomeKindOfPersona(persona)} />}
        />
      </ZGrid>
      <ChangeWalletDialog
        open={walletDialogOpen}
        onOpenChange={setWalletDialogOpen}
        currentAddress={payoutWallet?.address ?? null}
        maskedEmail={maskedEmail}
      />
    </PageContainer>
  );
}
