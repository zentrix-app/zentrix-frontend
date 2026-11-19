import { getTranslations } from 'next-intl/server';

import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import type { ViewPersona } from '@/lib/view-persona';

import type { WalletCenterData, WithdrawLock } from '../api/types';
import { getWalletMock } from '../data/mock';
import { BalanceCard } from './balance-card';
import { StatementButton } from './statement-button';
import { WithdrawalHistory } from './withdrawal-history';
import { WithdrawForm } from './withdraw-form';

interface WalletViewProps {
  persona: ViewPersona;
}

// Negative balance blocks withdrawals first, then a missing payout wallet
function withdrawLock({
  balances,
  payoutWallet,
  agentLinked
}: WalletCenterData): WithdrawLock | null {
  if (balances.available < 0) return 'negative';
  if (!payoutWallet) return agentLinked ? 'noWallet' : 'unlinked';
  return null;
}

export async function WalletView({ persona }: WalletViewProps) {
  const t = await getTranslations('walletCenter.page');
  const data = getWalletMock(persona);
  const { balances, config, payoutWallet, running, lastClawback, history } = data;

  return (
    <PageContainer
      pageEyebrow={t('eyebrow')}
      pageTitle={t('title')}
      pageHeaderAction={<StatementButton />}
    >
      <ZGrid>
        <BalanceCard
          balances={balances}
          config={config}
          running={running}
          lastClawback={lastClawback}
        />
        <WithdrawForm
          available={balances.available}
          config={config}
          payoutWallet={payoutWallet}
          lock={withdrawLock(data)}
        />
        <WithdrawalHistory rows={history} />
      </ZGrid>
    </PageContainer>
  );
}
