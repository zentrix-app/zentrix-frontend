import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { walletService } from './service';
import type {
  CreatePayoutWalletPayload,
  CreateWithdrawalPayload,
  PayoutWalletDto,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

export const walletKeys = {
  all: ['wallet'] as const,
  balances: (tenantId?: string, userId?: string) =>
    [...walletKeys.all, 'balances', tenantId ?? 'default', userId ?? 'me'] as const,
  wallets: () => [...walletKeys.all, 'payout-wallets'] as const,
  withdrawals: () => [...walletKeys.all, 'withdrawals'] as const
};

export function useWalletBalances(tenantId: string = 'default', userId: string = 'me') {
  return useQuery<WalletBalanceDto>({
    queryKey: walletKeys.balances(tenantId, userId),
    queryFn: () => walletService.getBalances(tenantId, userId)
  });
}

export function usePayoutWallets() {
  return useQuery<PayoutWalletDto[]>({
    queryKey: walletKeys.wallets(),
    queryFn: () => walletService.getPayoutWallets()
  });
}

export function useWithdrawalsHistory() {
  return useQuery<WithdrawalRecordDto[]>({
    queryKey: walletKeys.withdrawals(),
    queryFn: () => walletService.getWithdrawals()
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
