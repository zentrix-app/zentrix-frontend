import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { walletKeys } from '@/lib/query-keys';
import { walletService } from './service';
import type {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

export { walletKeys };

export function useWalletBalances(tenantId?: string, userId?: string) {
  return useQuery<WalletBalanceDto>({
    queryKey: walletKeys.balances(tenantId, userId),
    queryFn: ({ signal }) => walletService.getBalances(tenantId, userId, { signal })
  });
}

export function usePayoutWallets(tenantId?: string, userId?: string) {
  return useQuery<PayoutWalletDto[]>({
    queryKey: walletKeys.wallets(tenantId, userId),
    queryFn: ({ signal }) => walletService.getPayoutWallets(tenantId, userId, { signal })
  });
}

export function useWithdrawalsHistory(tenantId?: string, userId?: string) {
  return useQuery<WithdrawalRecordDto[]>({
    queryKey: walletKeys.withdrawals(tenantId, userId),
    queryFn: ({ signal }) => walletService.getWithdrawals(tenantId, userId, { signal })
  });
}

export function useCreatePayoutWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreatePayoutWalletPayload) => walletService.createPayoutWallet(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.wallets() });
    }
  });
}

export function useSetDefaultPayoutWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (walletId: string) => walletService.setDefaultPayoutWallet(walletId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.wallets() });
    }
  });
}

export function useCreateWithdrawal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateWithdrawalPayload) => walletService.createWithdrawal(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.all });
    }
  });
}
