'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import { ACTIVE_TENANT } from '@/config/tenant';
import { useAppUser } from '@/lib/auth';
import type { ViewPersona } from '@/lib/view-persona';

import type { WalletBalances, WithdrawalRecord } from '../types';
import { WITHDRAW_CONFIG } from '../constants';
import { usePayoutWallets, useWalletBalances, useWithdrawalsHistory } from '../queries';
import {
  computeWithdrawLock,
  findRunningWithdrawal,
  selectPayoutWallet,
  toRunningWithdrawal,
  toWithdrawalRecord
} from '../withdraw-logic';
import { BalanceCard } from './balance-card';
import { StatementButton } from './statement-button';
import { WalletLoadError } from './wallet-load-error';
import { WithdrawalHistory } from './withdrawal-history';
import { WithdrawForm } from './withdraw-form';

interface WalletViewProps {
  persona: ViewPersona;
}

export function WalletView({ persona }: WalletViewProps) {
  const t = useTranslations('walletCenter.page');
  const { user } = useAppUser();
  const personaMeta = SHELL_PERSONAS[persona];

  const tenantId = user?.tenantId || personaMeta?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId =
    user?.tenantUserId || personaMeta?.tenantUserId || '10000000-0000-0000-0000-000000000001';

  const balanceQuery = useWalletBalances(tenantId, tenantUserId);
  const walletsQuery = usePayoutWallets(tenantId, tenantUserId);
  const historyQuery = useWithdrawalsHistory(tenantId, tenantUserId);

  const balanceData = balanceQuery.data;
  const balances: WalletBalances = {
    available: balanceData?.availableBalance ?? 0,
    processing: balanceData?.pendingBalance ?? 0,
    withdrawn: balanceData?.totalWithdrawn ?? 0
  };

  const payoutWallet = selectPayoutWallet(walletsQuery.data);
  const history: WithdrawalRecord[] = (historyQuery.data ?? []).map(toWithdrawalRecord);
  const running = toRunningWithdrawal(findRunningWithdrawal(historyQuery.data));

  const lock = computeWithdrawLock({
    loadFailed: balanceQuery.isError || walletsQuery.isError,
    available: balances.available,
    payoutWallet,
    wallets: walletsQuery.data,
    agentLinked: persona !== 'f2-unlinked'
  });

  return (
    <PageContainer
      pageEyebrow={t('eyebrow')}
      pageTitle={t('title')}
      pageHeaderAction={<StatementButton />}
    >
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
          tenantId={tenantId}
          tenantUserId={tenantUserId}
          lock={lock}
        />
        {historyQuery.isError ? (
          <WalletLoadError span={8} onRetry={() => historyQuery.refetch()} />
        ) : (
          <WithdrawalHistory rows={history} />
        )}
      </ZGrid>
    </PageContainer>
  );
}
