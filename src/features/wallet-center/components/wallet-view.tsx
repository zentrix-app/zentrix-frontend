'use client';

import { useTranslations } from 'next-intl';

import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { ACTIVE_TENANT } from '@/config/tenant';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';
import { IncomeKind } from '@/features/settings-center/types';
import { maskEmail } from '@/features/settings-center/format';

import { FALLBACK_USER_EMAIL, WITHDRAW_CONFIG } from '../constants';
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

  const tenantId = user?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId = user?.tenantUserId || '';

  const { data: balanceData } = useWalletBalances(tenantId, tenantUserId);
  const { data: payoutWallets } = usePayoutWallets(tenantId, tenantUserId);
  const { data: withdrawalHistory } = useWithdrawalsHistory(tenantId, tenantUserId);

  const balances = toWalletBalances(balanceData);
  const payoutWallet = toPayoutWallet(payoutWallets);
  const history = toWithdrawalHistory(withdrawalHistory);
  const running = toRunningWithdrawal(withdrawalHistory);

  const lock = computeWithdrawLock({
    available: balances.available,
    hasRunning: running !== null,
    hasWallet: payoutWallet !== null,
    isAgentLinked: persona !== ViewPersona.F2_UNLINKED
  });

  const maskedEmail = maskEmail(user?.email || FALLBACK_USER_EMAIL);

  return (
    <PageContainer pageEyebrow={t('eyebrow')} pageHeaderAction={<StatementButton />}>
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
          maskedEmail={maskedEmail}
          tenantId={tenantId}
          tenantUserId={tenantUserId}
          lock={lock}
        />
        <FinancialActivityHub
          withdrawals={history}
          ledgerEntries={[]}
          incomeKind={REBATE_PERSONAS.has(persona) ? IncomeKind.REBATE : IncomeKind.COMMISSION}
        />
      </ZGrid>
    </PageContainer>
  );
}
