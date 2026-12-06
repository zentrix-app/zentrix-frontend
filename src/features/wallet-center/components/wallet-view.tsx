'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';
import { IncomeKind } from '@/features/settings-center/types';
import { maskEmail } from '@/features/settings-center/format';
import { PayoutStatus } from '@/features/payout/types';
import { usePayoutStatus } from '@/features/payout/queries';

import { UNKNOWN_VALUE, WITHDRAW_CONFIG } from '../constants';
import {
  computeWithdrawLock,
  findRunningWithdrawal,
  mergePayoutStatus,
  toPayoutWallet,
  toRunningWithdrawal,
  toWalletBalances,
  toWithdrawalHistory
} from '../mappers';
import { usePayoutWallets, useWalletBalances, useWithdrawalsHistory, walletKeys } from '../queries';
import { BalanceCard } from './balance-card';
import { FinancialActivityHub } from './financial-activity-hub';
import { WalletLoadError } from './wallet-load-error';
import { WithdrawForm } from './withdraw-form';

interface WalletViewProps {
  persona: ViewPersona;
}

const REBATE_PERSONAS: ReadonlySet<ViewPersona> = new Set([
  ViewPersona.F2,
  ViewPersona.F2_UNLINKED
]);

const TERMINAL_PAYOUT_STATUSES: ReadonlySet<PayoutStatus> = new Set([
  PayoutStatus.CONFIRMED,
  PayoutStatus.FAILED
]);

export function WalletView({ persona }: WalletViewProps) {
  const t = useTranslations('walletCenter.page');
  const { user } = useAppUser();

  // Signed-in user's own ids; queries stay disabled until both are known
  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  const balanceQuery = useWalletBalances(tenantId, tenantUserId);
  const walletsQuery = usePayoutWallets(tenantId, tenantUserId);
  const historyQuery = useWithdrawalsHistory(tenantId, tenantUserId);

  const activeWithdrawal = findRunningWithdrawal(historyQuery.data);
  const payoutQuery = usePayoutStatus(activeWithdrawal?.id ?? '', Boolean(activeWithdrawal?.id));
  const mergedHistory = mergePayoutStatus(historyQuery.data, payoutQuery.data);

  const queryClient = useQueryClient();
  const payoutStatus = payoutQuery.data?.status;
  React.useEffect(() => {
    if (payoutStatus && TERMINAL_PAYOUT_STATUSES.has(payoutStatus)) {
      void queryClient.invalidateQueries({ queryKey: walletKeys.all });
    }
  }, [payoutStatus, queryClient]);

  const balances = toWalletBalances(balanceQuery.data);
  const payoutWallet = toPayoutWallet(walletsQuery.data);
  const history = toWithdrawalHistory(mergedHistory);
  const running = toRunningWithdrawal(mergedHistory);

  const lock = computeWithdrawLock({
    loadFailed: balanceQuery.isError || walletsQuery.isError,
    available: balances.available,
    payoutWallet,
    wallets: walletsQuery.data,
    agentLinked: persona !== ViewPersona.F2_UNLINKED
  });

  const maskedEmail = user?.email ? maskEmail(user.email) : UNKNOWN_VALUE;

  return (
    <PageContainer pageEyebrow={t('eyebrow')}>
      <ZGrid>
        {balanceQuery.isError ? (
          <WalletLoadError span={8} onRetry={() => balanceQuery.refetch()} />
        ) : (
          <BalanceCard
            balances={balances}
            config={WITHDRAW_CONFIG}
            running={running}
            lastClawback={null}
          />
        )}
        <WithdrawForm
          available={balances.available}
          config={WITHDRAW_CONFIG}
          payoutWallet={payoutWallet}
          maskedEmail={maskedEmail}
          tenantId={tenantId}
          tenantUserId={tenantUserId}
          lock={lock}
        />
        <FinancialActivityHub
          withdrawals={history}
          withdrawalsFailed={historyQuery.isError}
          onRetryWithdrawals={() => historyQuery.refetch()}
          ledgerEntries={[]}
          incomeKind={REBATE_PERSONAS.has(persona) ? IncomeKind.REBATE : IncomeKind.COMMISSION}
        />
      </ZGrid>
    </PageContainer>
  );
}
