import {
  mutationOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient
} from '@tanstack/react-query';
import { ApiError } from '@/lib/services/base.service';
import type { PaginatedResult } from '@/lib/services/service-types';
import { walletKeys } from '@/lib/query-keys';
import { walletService } from './service';
import type {
  AutoWithdrawConfig,
  CreateWithdrawalPayload,
  PayoutWalletDto,
  RegisterPayoutWalletPayload,
  UpdateAutoWithdrawPayload,
  VerifyPayoutWalletOtpPayload,
  WalletBalanceDto,
  WithdrawalRecordDto,
  WithdrawConfig
} from './types';

export { walletKeys };

const UNSUPPORTED_ENDPOINT_STATUSES: ReadonlySet<number> = new Set([404, 405, 501]);

export function isUnsupportedEndpointError(error: unknown): boolean {
  return error instanceof ApiError && UNSUPPORTED_ENDPOINT_STATUSES.has(error.statusCode);
}

// Queries are disabled until both ids are known, so this only guards direct calls
function requireIds(tenantId?: string, userId?: string): [string, string] {
  if (!tenantId || !userId) throw new Error('Signed-in tenant ids are required');
  return [tenantId, userId];
}

export function useWalletBalances(tenantId?: string, userId?: string) {
  return useQuery<WalletBalanceDto>({
    queryKey: walletKeys.balances(tenantId, userId),
    queryFn: ({ signal }) => walletService.getBalances(...requireIds(tenantId, userId), { signal }),
    // Wait for the signed-in user's ids instead of calling with blanks
    enabled: Boolean(tenantId && userId)
  });
}

export function usePayoutWallets(tenantId?: string, userId?: string) {
  return useQuery<PayoutWalletDto[]>({
    queryKey: walletKeys.wallets(tenantId, userId),
    queryFn: ({ signal }) =>
      walletService.getPayoutWallets(...requireIds(tenantId, userId), { signal }),
    enabled: Boolean(tenantId && userId)
  });
}

export function useWithdrawalLimits(tenantId?: string) {
  return useQuery<WithdrawConfig>({
    queryKey: walletKeys.limits(tenantId),
    queryFn: ({ signal }) => walletService.getWithdrawalLimits({ signal }),
    enabled: Boolean(tenantId),
    retry: (failureCount, error) => !isUnsupportedEndpointError(error) && failureCount < 2
  });
}

export function useWithdrawalsHistory(tenantId?: string, userId?: string) {
  return useQuery<WithdrawalRecordDto[]>({
    queryKey: walletKeys.withdrawals(tenantId, userId),
    queryFn: ({ signal }) =>
      walletService.getWithdrawals(...requireIds(tenantId, userId), { signal }),
    enabled: Boolean(tenantId && userId)
  });
}

export function useWithdrawalsHistoryPaginated(
  tenantId?: string,
  userId?: string,
  page: number = 1,
  pageSize: number = 10
) {
  return useQuery<PaginatedResult<WithdrawalRecordDto>>({
    queryKey: walletKeys.withdrawals(tenantId, userId, page),
    queryFn: ({ signal }) =>
      walletService.getWithdrawalsPaginated(
        ...requireIds(tenantId, userId),
        { page, pageSize },
        { signal }
      ),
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

// Refreshes after errors too: a timed-out request may still have held the money
export function createWithdrawalMutation(queryClient: QueryClient) {
  return mutationOptions({
    mutationFn: (payload: CreateWithdrawalPayload) => walletService.createWithdrawal(payload),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: walletKeys.all });
    }
  });
}

export function useCreateWithdrawal() {
  return useMutation(createWithdrawalMutation(useQueryClient()));
}

export function useAutoWithdrawConfig(tenantId?: string, userId?: string) {
  return useQuery<AutoWithdrawConfig>({
    queryKey: walletKeys.autoWithdraw(tenantId, userId),
    queryFn: ({ signal }) =>
      walletService.getAutoWithdrawConfig(...requireIds(tenantId, userId), { signal }),
    enabled: Boolean(tenantId && userId),
    retry: (failureCount, error) => !isUnsupportedEndpointError(error) && failureCount < 2
  });
}

export function useUpdateAutoWithdrawConfig() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdateAutoWithdrawPayload) =>
      walletService.updateAutoWithdrawConfig(payload),
    onSuccess: (updated, payload) => {
      queryClient.setQueryData(
        walletKeys.autoWithdraw(payload.tenantId, payload.tenantUserId),
        updated
      );
      void queryClient.invalidateQueries({ queryKey: walletKeys.autoWithdraw() });
    }
  });
}
