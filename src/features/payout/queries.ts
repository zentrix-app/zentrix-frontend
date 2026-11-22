import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { walletKeys } from '@/features/wallet-center/queries';
import { PAYOUT_CONSTANTS } from './constants';
import { payoutService } from './service';
import { HotWalletBalanceDto, PayoutDetailDto, RetryPayoutResponseDto } from './types';

export const payoutKeys = {
  all: ['payout'] as const,
  detail: (withdrawalId: string) => [...payoutKeys.all, 'detail', withdrawalId] as const,
  hotWallet: () => [...payoutKeys.all, 'hot-wallet'] as const
};

export function usePayoutStatus(withdrawalId: string, enabled: boolean = true) {
  return useQuery<PayoutDetailDto>({
    queryKey: payoutKeys.detail(withdrawalId),
    queryFn: ({ signal }) => payoutService.getPayoutStatus(withdrawalId, { signal }),
    enabled: enabled && !!withdrawalId,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      return status === 'BROADCAST' || status === 'REQUESTED'
        ? PAYOUT_CONSTANTS.REFETCH_INTERVAL_MS
        : false;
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
