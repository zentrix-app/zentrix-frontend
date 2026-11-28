import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { walletService } from './service';
import type {
  CreateWithdrawalPayload,
  PayoutWalletDto,
  RegisterPayoutWalletPayload,
  VerifyPayoutWalletOtpPayload,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

export const walletKeys = {
  all: ['wallet'] as const,
  balances: (tenantId?: string, userId?: string) =>
    [...walletKeys.all, 'balances', tenantId ?? 'default', userId ?? 'me'] as const,
  wallets: (tenantId?: string, userId?: string) =>
    tenantId
      ? ([...walletKeys.all, 'payout-wallets', tenantId, userId ?? 'me'] as const)
      : ([...walletKeys.all, 'payout-wallets'] as const),
  withdrawals: (tenantId?: string, userId?: string) =>
    tenantId
      ? ([...walletKeys.all, 'withdrawals', tenantId, userId ?? 'me'] as const)
      : ([...walletKeys.all, 'withdrawals'] as const)
};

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

// Registering (or resending) creates a PENDING_OTP wallet row, so the list changes too
export function useRegisterPayoutWallet() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: RegisterPayoutWalletPayload) =>
      walletService.registerPayoutWallet(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: walletKeys.wallets() });
    }
  });
}

export function useVerifyPayoutWalletOtp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: VerifyPayoutWalletOtpPayload) =>
      walletService.verifyPayoutWalletOtp(payload),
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
