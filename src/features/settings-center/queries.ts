import { useQuery } from '@tanstack/react-query';
import { QUERY_STALE_TIME_MS } from '@/config/constants';
import { SETTINGS_QUERY_ROOT } from './constants';
import { settingsCenterService } from './service';
import type { PayoutWallet } from './types';

export const settingsKeys = {
  all: [SETTINGS_QUERY_ROOT] as const,
  payoutWallet: (tenantId: string, tenantUserId: string) =>
    [...settingsKeys.all, 'payout-wallet', tenantId, tenantUserId] as const
};

export function usePayoutWallet(tenantId: string, tenantUserId: string) {
  return useQuery<PayoutWallet | null>({
    queryKey: settingsKeys.payoutWallet(tenantId, tenantUserId),
    queryFn: ({ signal }) =>
      settingsCenterService.getPayoutWallet(tenantId, tenantUserId, { signal }),
    enabled: Boolean(tenantId && tenantUserId),
    staleTime: QUERY_STALE_TIME_MS.DEFAULT
  });
}
