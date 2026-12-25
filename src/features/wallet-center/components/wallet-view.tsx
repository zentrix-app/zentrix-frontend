'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import PageContainer from '@/components/layout/page-container';
import { ZCard, ZCardBody, ZGrid } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';
import { maskEmail } from '@/features/settings-center/format';
import { PayoutStatus } from '@/features/payout/types';
import { usePayoutStatus } from '@/features/payout/queries';

import { UNKNOWN_VALUE, WITHDRAW_CONFIG, WITHDRAW_MESSAGES } from '../constants';
import {
  computeWithdrawLock,
  findPayoutToPoll,
  mergePayoutStatus,
  toPayoutWallet,
  toRunningWithdrawals,
  toLimitsState,
  toWalletBalances,
  toWithdrawalHistory
} from '../mappers';
import {
  usePayoutWallets,
  useWalletBalances,
  useWithdrawalLimits,
  useWithdrawalsHistory,
  useWithdrawalsHistoryPaginated,
  walletKeys
} from '../queries';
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

  const [historyPage, setHistoryPage] = React.useState(1);

  const balanceQuery = useWalletBalances(tenantId, tenantUserId);
  const walletsQuery = usePayoutWallets(tenantId, tenantUserId);
  const limitsQuery = useWithdrawalLimits(tenantId);
  const historyQuery = useWithdrawalsHistoryPaginated(tenantId, tenantUserId, historyPage, 10);

  // Newest rows whatever history page is open, so a running withdrawal never disappears
  const recentQuery = useWithdrawalsHistory(tenantId, tenantUserId);

  const historyRows = historyQuery.data?.data;
  const recentRows = recentQuery.data ?? historyRows;
  const polled = findPayoutToPoll(recentRows);
  const payoutQuery = usePayoutStatus(polled?.id ?? '', polled !== undefined);
  const mergedHistory = mergePayoutStatus(historyRows, payoutQuery.data);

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
  const running = toRunningWithdrawals(mergePayoutStatus(recentRows, payoutQuery.data));

  const lock = computeWithdrawLock({
    loadFailed: balanceQuery.isError || walletsQuery.isError,
    walletStatus: balanceQuery.data?.status,
    available: balances.available,
    payoutWallet,
    wallets: walletsQuery.data,
    agentLinked: persona !== ViewPersona.F2_UNLINKED
  });

  const maskedEmail = user?.email ? maskEmail(user.email) : UNKNOWN_VALUE;
  const [walletDialogOpen, setWalletDialogOpen] = React.useState(false);

  return (
    <PageContainer pageEyebrow={t('eyebrow')}>
      <ZGrid>
        {balanceQuery.isError ? (
          <WalletLoadError span={7} onRetry={() => balanceQuery.refetch()} />
        ) : (
          <BalanceCard
            balances={balances}
            payoutWallet={payoutWallet}
            tenantId={tenantId}
            tenantUserId={tenantUserId}
            onChangeWalletClick={() => setWalletDialogOpen(true)}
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
          tenantId={tenantId}
          tenantUserId={tenantUserId}
          lock={lock}
          onOpenWalletDialog={() => setWalletDialogOpen(true)}
          span={5}
        />
        {balances.available < 0 && (
          <div className='col-span-12'>
            <NegativeBalanceAlert balance={balances.available} clawback={null} />
          </div>
        )}
        {running.length > 0 && (
          <ZCard span={12}>
            <ZCardBody className='gap-4 p-5'>
              {running.map((withdrawal, index) => (
                <RunningWithdrawal key={`${withdrawal.code}-${index}`} withdrawal={withdrawal} />
              ))}
            </ZCardBody>
          </ZCard>
        )}
        {historyQuery.isError ? (
          <WalletLoadError span={12} onRetry={() => historyQuery.refetch()} />
        ) : (
          <WithdrawalHistory
            rows={history}
            pagination={historyQuery.data?.pagination}
            onPageChange={setHistoryPage}
            span={12}
          />
        )}
      </ZGrid>
      <ChangeWalletDialog
        open={walletDialogOpen}
        onOpenChange={setWalletDialogOpen}
        currentAddress={payoutWallet?.address ?? null}
        maskedEmail={maskedEmail}
        onVerified={() => toast.success(WITHDRAW_MESSAGES.WALLET_UPDATED)}
      />
    </PageContainer>
  );
}
