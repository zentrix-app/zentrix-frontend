import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { payoutKeys, walletKeys } from '@/lib/query-keys';
import { PAYOUT_CONSTANTS } from './constants';
import { payoutService } from './service';
import {
  PayoutStatus,
  type HotWalletBalanceDto,
  type PayoutDetailDto,
  type RetryPayoutResponseDto
} from './types';

const POLLING_STATUSES: ReadonlySet<PayoutStatus> = new Set([
  PayoutStatus.BROADCAST,
  PayoutStatus.REQUESTED
]);

export { payoutKeys };

export function usePayoutStatus(withdrawalId: string, enabled: boolean = true) {
  return useQuery<PayoutDetailDto>({
    queryKey: payoutKeys.detail(withdrawalId),
    queryFn: ({ signal }) => payoutService.getPayoutStatus(withdrawalId, { signal }),
    enabled: enabled && !!withdrawalId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status && POLLING_STATUSES.has(status) ? PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS : false;
    }
  });
}

export function useHotWalletBalance(enabled: boolean = true) {
  return useQuery<HotWalletBalanceDto>({
    queryKey: payoutKeys.hotWallet(),
    queryFn: ({ signal }) => payoutService.getHotWalletBalance({ signal }),
    enabled
  });
}

export function useRetryPayout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (withdrawalId: string) => payoutService.retryPayout(withdrawalId),
    onSuccess: (_: RetryPayoutResponseDto, withdrawalId: string) => {
      queryClient.invalidateQueries({ queryKey: payoutKeys.detail(withdrawalId) });
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    }
  });
}
