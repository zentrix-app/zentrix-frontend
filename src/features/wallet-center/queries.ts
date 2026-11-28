import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { walletKeys } from '@/lib/query-keys';
import { walletService } from './service';
import type {
  CreateWithdrawalPayload,
  PayoutWalletDto,
  RegisterPayoutWalletPayload,
  VerifyPayoutWalletOtpPayload,
  WalletBalanceDto,
  WithdrawalRecordDto
} from './types';

export { walletKeys };

export function useWalletBalances(tenantId?: string, userId?: string) {
  return useQuery<WalletBalanceDto>({
    queryKey: walletKeys.balances(tenantId, userId),
    queryFn: ({ signal }) => walletService.getBalances(tenantId, userId, { signal }),
    // Wait for the signed-in user's ids instead of calling with blanks
    enabled: Boolean(tenantId && userId)
  });
}

export function usePayoutWallets(tenantId?: string, userId?: string) {
  return useQuery<PayoutWalletDto[]>({
    queryKey: walletKeys.wallets(tenantId, userId),
    queryFn: ({ signal }) => walletService.getPayoutWallets(tenantId, userId, { signal }),
    enabled: Boolean(tenantId && userId)
  });
}

export function useWithdrawalsHistory(tenantId?: string, userId?: string) {
  return useQuery<WithdrawalRecordDto[]>({
    queryKey: walletKeys.withdrawals(tenantId, userId),
    queryFn: ({ signal }) => walletService.getWithdrawals(tenantId, userId, { signal }),
    enabled: Boolean(tenantId && userId)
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
