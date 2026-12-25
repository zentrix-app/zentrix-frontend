import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';
import { payoutKeys } from '@/lib/query-keys';
import { PAYOUT_CONSTANTS } from './constants';
import { payoutService } from './service';
import { PayoutStatus, type HotWalletBalanceDto, type PayoutDetailDto } from './types';

const POLL_INTERVAL_MS: ReadonlyMap<PayoutStatus, number> = new Map([
  [PayoutStatus.PENDING, PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS],
  [PayoutStatus.SIGNING, PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS],
  [PayoutStatus.BROADCAST, PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS],
  [PayoutStatus.REQUESTED, PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS],
  [PayoutStatus.QUEUED, PAYOUT_CONSTANTS.QUEUED_REFETCH_INTERVAL_MS]
]);

export { payoutKeys };

export const payoutStatusOptions = (withdrawalId: string) =>
  queryOptions({
    queryKey: payoutKeys.detail(withdrawalId),
    queryFn: ({ signal }) => payoutService.getPayoutStatus(withdrawalId, { signal }),
    retry: false,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      // payout-svc answers 404 until it has picked up a new withdrawal
      if (!status) return PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS;
      return POLL_INTERVAL_MS.get(status) ?? false;
    }
  });

const loadedPayouts = (results: Array<{ data?: PayoutDetailDto }>): PayoutDetailDto[] =>
  results.flatMap(({ data }) => (data ? [data] : []));

/** Live status of several payouts; those not loaded yet are left out. */
export function usePayoutStatuses(withdrawalIds: string[]): PayoutDetailDto[] {
  return useQueries({ queries: withdrawalIds.map(payoutStatusOptions), combine: loadedPayouts });
}

export function useHotWalletBalance(enabled: boolean = true) {
  return useQuery<HotWalletBalanceDto>({
    queryKey: payoutKeys.hotWallet(),
    queryFn: ({ signal }) => payoutService.getHotWalletBalance({ signal }),
    enabled
  });
}
