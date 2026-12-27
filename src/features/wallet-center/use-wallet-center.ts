import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';

import { useKycState } from '@/features/kyc/queries';
import { usePayoutStatuses } from '@/features/payout/queries';
import { PayoutStatus } from '@/features/payout/types';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';

import {
  computeWithdrawLock,
  mergePayoutStatuses,
  toPayoutWallet,
  toWalletBalances,
  toWithdrawalHistory
} from './mappers';
import {
  refreshWalletUntilBooked,
  usePayoutWallets,
  useWalletBalances,
  useWithdrawalLimits,
  useWithdrawalsHistory,
  useWithdrawalsHistoryPaginated
} from './queries';
import { findPayoutsToPoll } from './running-withdrawals';
import { useTrackedWithdrawals } from './use-tracked-withdrawals';

const HISTORY_PAGE_SIZE = 10;

const TERMINAL_PAYOUT_STATUSES: ReadonlySet<PayoutStatus> = new Set([
  PayoutStatus.CONFIRMED,
  PayoutStatus.FAILED
]);

/** Everything the wallet page shows, for the signed-in member only. */
export function useWalletCenter(persona: ViewPersona) {
  const { user, isLoaded } = useAppUser();
  // Queries stay disabled until both ids are known
  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;
  const [historyPage, setHistoryPage] = React.useState(1);

  const balanceQuery = useWalletBalances(tenantId, tenantUserId);
  const walletsQuery = usePayoutWallets(tenantId, tenantUserId);
  const limitsQuery = useWithdrawalLimits(tenantId);
  const kycQuery = useKycState();
  const historyQuery = useWithdrawalsHistoryPaginated(
    tenantId,
    tenantUserId,
    historyPage,
    HISTORY_PAGE_SIZE
  );
  // Newest rows whatever history page is open, so a running withdrawal never disappears
  const recentQuery = useWithdrawalsHistory(tenantId, tenantUserId);

  const historyRows = historyQuery.data?.data;
  const recentRows = recentQuery.data ?? historyRows;
  const payouts = usePayoutStatuses(findPayoutsToPoll(recentRows));
  const { running, dismiss } = useTrackedWithdrawals(
    recentRows,
    mergePayoutStatuses(recentRows, payouts)
  );

  // Without ids the queries never start, so waiting for them would never end
  const canLoad = !isLoaded || Boolean(tenantId && tenantUserId);

  const queryClient = useQueryClient();
  // Empty again once wallet-svc has booked them: only running withdrawals are polled
  const settledIds = payouts
    .filter((payout) => TERMINAL_PAYOUT_STATUSES.has(payout.status))
    .map((payout) => payout.withdrawalId)
    .join();
  React.useEffect(
    () => (settledIds ? refreshWalletUntilBooked(queryClient) : undefined),
    [settledIds, queryClient]
  );

  const balances = toWalletBalances(balanceQuery.data);
  const payoutWallet = toPayoutWallet(walletsQuery.data);

  return {
    user,
    balanceQuery,
    walletsQuery,
    limitsQuery,
    historyQuery,
    balanceLoading: canLoad && balanceQuery.isPending,
    historyLoading: canLoad && historyQuery.isPending,
    setHistoryPage,
    balances,
    payoutWallet,
    history: toWithdrawalHistory(mergePayoutStatuses(historyRows, payouts)),
    running,
    dismissWithdrawal: dismiss,
    lock: computeWithdrawLock({
      loadFailed: balanceQuery.isError || walletsQuery.isError,
      walletStatus: balanceQuery.data?.status,
      available: balances.available,
      payoutWallet,
      wallets: walletsQuery.data,
      agentLinked: persona !== ViewPersona.F2_UNLINKED,
      kyc: kycQuery.data
    })
  };
}
