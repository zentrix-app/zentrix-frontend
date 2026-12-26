'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZGrid } from '@/components/zentrix/primitives';
import { LedgerSection } from '@/features/settings-center/components/ledger-section';
import { maskEmail } from '@/features/settings-center/format';
import { incomeKindOfPersona } from '@/features/settings-center/mappers';
import type { ViewPersona } from '@/lib/view-persona';

import { UNKNOWN_VALUE, WITHDRAW_CONFIG } from '../constants';
import { toLimitsState } from '../mappers';
import { useWalletCenter } from '../use-wallet-center';
import { BalanceCard } from './balance-card';
import { NegativeBalanceAlert } from './negative-balance-alert';
import { RunningWithdrawal } from './running-withdrawal';
import { WalletLoadError } from './wallet-load-error';
import { WithdrawForm } from './withdraw-form';
import { WithdrawalHistory } from './withdrawal-history';

const ChangeWalletDialog = dynamic(
  () =>
    import('@/features/settings-center/components/change-wallet-dialog').then(
      (mod) => mod.ChangeWalletDialog
    ),
  { ssr: false }
);

interface WalletViewProps {
  persona: ViewPersona;
}

export function WalletView({ persona }: WalletViewProps) {
  const t = useTranslations('walletCenter.page');
  const wallet = useWalletCenter(persona);
  const { user, balances, payoutWallet, balanceQuery, limitsQuery, historyQuery } = wallet;
  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);
  const maskedEmail = user?.email ? maskEmail(user.email) : UNKNOWN_VALUE;

  return (
    <PageContainer pageEyebrow={t('eyebrow')} pageTitle={t('title')}>
      <ZGrid>
        {balanceQuery.isError ? (
          <WalletLoadError span={7} onRetry={() => balanceQuery.refetch()} />
        ) : (
          <BalanceCard
            balances={balances}
            payoutWallet={payoutWallet}
            wallets={wallet.walletsQuery.data}
            tenantId={user?.tenantId}
            tenantUserId={user?.tenantUserId}
            onAddWallet={() => setWalletDialogOpen(true)}
            span={7}
          />
        )}
        <WithdrawForm
          available={balances.available}
          config={limitsQuery.data ?? WITHDRAW_CONFIG}
          limitsState={toLimitsState(limitsQuery)}
          onRetryLimits={() => void limitsQuery.refetch()}
          payoutWallet={payoutWallet}
          maskedEmail={maskedEmail}
          tenantId={user?.tenantId}
          tenantUserId={user?.tenantUserId}
          lock={wallet.lock}
          onOpenWalletDialog={() => setWalletDialogOpen(true)}
          span={5}
        />
        {balances.available < 0 && (
          <div className='col-span-12'>
            <NegativeBalanceAlert balance={balances.available} clawback={null} />
          </div>
        )}
        {wallet.running.length > 0 && (
          <ZCard span={12}>
            <ZCardBody className='gap-4 p-5'>
              {wallet.running.map((withdrawal, index) => (
                <RunningWithdrawal key={`${withdrawal.code}-${index}`} withdrawal={withdrawal} />
              ))}
            </ZCardBody>
          </ZCard>
        )}
        {historyQuery.isError ? (
          <WalletLoadError span={12} onRetry={() => historyQuery.refetch()} />
        ) : (
          <WithdrawalHistory
            rows={wallet.history}
            pagination={historyQuery.data?.pagination}
            onPageChange={wallet.setHistoryPage}
            span={12}
          />
        )}
        <LedgerSection incomeKind={incomeKindOfPersona(persona)} />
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
