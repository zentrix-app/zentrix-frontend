'use client';

import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';
import { IncomeKind } from '@/features/settings-center/types';
import { maskEmail } from '@/features/settings-center/format';

import { UNKNOWN_VALUE, WITHDRAW_CONFIG } from '../constants';
import {
  computeWithdrawLock,
  toPayoutWallet,
  toRunningWithdrawal,
  toWalletBalances,
  toWithdrawalHistory
} from '../mappers';
import { usePayoutWallets, useWalletBalances, useWithdrawalsHistory } from '../queries';
import { BalanceCard } from './balance-card';
import { FinancialActivityHub } from './financial-activity-hub';
import { StatementButton } from './statement-button';
import { WalletLoadError } from './wallet-load-error';
import { WithdrawForm } from './withdraw-form';

interface WalletViewProps {
  persona: ViewPersona;
}

const REBATE_PERSONAS: ReadonlySet<ViewPersona> = new Set([
  ViewPersona.F2,
  ViewPersona.F2_UNLINKED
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

  const balances = toWalletBalances(balanceQuery.data);
  const payoutWallet = toPayoutWallet(walletsQuery.data);
  const history = toWithdrawalHistory(historyQuery.data);
  const running = toRunningWithdrawal(historyQuery.data);

  const lock = computeWithdrawLock({
    loadFailed: balanceQuery.isError || walletsQuery.isError,
    available: balances.available,
    payoutWallet,
    wallets: walletsQuery.data,
    agentLinked: persona !== ViewPersona.F2_UNLINKED
  });

  const maskedEmail = user?.email ? maskEmail(user.email) : UNKNOWN_VALUE;

  return (
    <PageContainer pageEyebrow={t('eyebrow')} pageHeaderAction={<StatementButton />}>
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
