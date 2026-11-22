'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import { ACTIVE_TENANT } from '@/config/tenant';
import { useAppUser } from '@/lib/auth';
import type { ViewPersona } from '@/lib/view-persona';

import type {
  PayoutWallet,
  RunningWithdrawal as RunningWithdrawalData,
  WalletBalances,
  WithdrawLock,
  WithdrawalRecord,
  WithdrawalStatus
} from '../types';
import { formatWithdrawalCode } from '../format';
import { WITHDRAW_CONFIG } from '../constants';
import { usePayoutWallets, useWalletBalances, useWithdrawalsHistory } from '../queries';
import { BalanceCard } from './balance-card';
import { StatementButton } from './statement-button';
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

  const { data: balanceData } = useWalletBalances(tenantId, tenantUserId);
  const { data: payoutWallets } = usePayoutWallets(tenantId, tenantUserId);
  const { data: withdrawalHistory } = useWithdrawalsHistory(tenantId, tenantUserId);

  const balances: WalletBalances = {
    available: balanceData?.availableBalance ?? 0,
    processing: balanceData?.pendingBalance ?? 0,
    withdrawn: balanceData?.totalWithdrawn ?? 0
  };

  const defaultWallet = payoutWallets?.find((w) => w.isDefault) || payoutWallets?.[0];
  const payoutWallet: PayoutWallet | null = defaultWallet
    ? {
        id: defaultWallet.id,
        address: defaultWallet.address,
        verified: defaultWallet.verified ?? true
      }
    : null;

  const history: WithdrawalRecord[] = (withdrawalHistory || []).map((w, index) => {
    let status: WithdrawalStatus = 'success';
    if (w.status === 'CONFIRMED') status = 'success';
    else if (w.status === 'FAILED') status = 'failedRefunded';
    else status = 'confirming';

    const id = w.id || `wd-${index}`;
    return {
      id,
      code: formatWithdrawalCode(id),
      createdAt: new Intl.DateTimeFormat('vi-VN', {
        dateStyle: 'short',
        timeStyle: 'short'
      }).format(new Date(w.createdAt)),
      amount: w.amount,
      received: w.netAmount,
      status,
      txHash: w.txHash ?? null
    };
  });

  const pendingItem = (withdrawalHistory || []).find(
    (w) =>
      w.status === 'REQUESTED' ||
      w.status === 'BROADCAST' ||
      (w.status as string) === 'PENDING' ||
      (w.status as string) === 'NEEDS_REVIEW'
  );

  const running: RunningWithdrawalData | null = pendingItem
    ? {
        code: formatWithdrawalCode(pendingItem.id),
        amount: pendingItem.amount,
        received: pendingItem.netAmount,
        confirmations: {
          done: pendingItem.status === 'BROADCAST' ? 6 : 1,
          required: 15
        },
        steps: [
          {
            key: 'created',
            state: 'done',
            time: new Intl.DateTimeFormat('vi-VN', { timeStyle: 'short' }).format(
              new Date(pendingItem.createdAt)
            )
          },
          {
            key: 'broadcast',
            state: pendingItem.status === 'BROADCAST' ? 'done' : 'active',
            txHash: pendingItem.txHash
          },
          {
            key: 'confirming',
            state: pendingItem.status === 'BROADCAST' ? 'active' : 'pending'
          },
          {
            key: 'completed',
            state: 'pending'
          }
        ]
      }
    : null;

  const isAgentLinked = persona !== 'f2-unlinked';
  function computeWithdrawLock(): WithdrawLock | null {
    if (balances.available < 0) return 'negative';
    if (running !== null) return null; // already handled by running status
    if (!payoutWallet) return isAgentLinked ? 'noWallet' : 'unlinked';
    return null;
  }

  return (
    <PageContainer
      pageEyebrow={t('eyebrow')}
      pageTitle={t('title')}
      pageHeaderAction={<StatementButton />}
    >
      <ZGrid>
        <BalanceCard
          balances={balances}
          config={WITHDRAW_CONFIG}
          running={running}
          lastClawback={null}
        />
        <WithdrawForm
          available={balances.available}
          config={WITHDRAW_CONFIG}
          payoutWallet={payoutWallet}
          tenantId={tenantId}
          tenantUserId={tenantUserId}
          lock={computeWithdrawLock()}
        />
        <WithdrawalHistory rows={history} />
      </ZGrid>
    </PageContainer>
  );
}
