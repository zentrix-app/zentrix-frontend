// ============================================================
// ZENTRIX CRM - Overview API
// User profile, pending balances, broker UID connection
// ============================================================

import { queryOptions } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';
import type { UserProfile, ConnectBrokerUidResult } from '@/types/api/users';

// ---------- Types ----------

export interface PendingBalance {
  walletAddress: string;
  pendingAmount: string;
  currency: string;
  brokerSlug: string;
}

export interface UpdateRebateRateResult {
  userId: string;
  newRate: number;
}

// ---------- Query Keys ----------

export const overviewKeys = {
  all: ['overview'] as const,
  profile: () => [...overviewKeys.all, 'profile'] as const,
  balance: (wallet: string) => [...overviewKeys.all, 'balance', wallet] as const
};

// ---------- Query Options ----------

/**
 * GET /users/me — full user profile with tier and rebate rate
 */
export function userProfileQueryOptions() {
  return queryOptions<UserProfile, Error>({
    queryKey: overviewKeys.profile(),
    queryFn: () => apiClient<UserProfile>('/users/me'),
    staleTime: 2 * 60 * 1000 // 2 minutes
  });
}

/**
 * GET /balances/pending?wallet=<address>
 */
export function pendingBalanceQueryOptions(wallet: string) {
  return queryOptions<PendingBalance, Error>({
    queryKey: overviewKeys.balance(wallet),
    queryFn: () => apiClient<PendingBalance>(`/balances/pending?wallet=${wallet}`),
    enabled: !!wallet
  });
}

// ---------- Mutations ----------

/**
 * POST /users/connect-broker-uid
 * Links an exchange UID (e.g. MT4/MT5 account ID) to the user's profile.
 */
export async function connectBrokerUid(
  exchangeUid: string,
  brokerSlug: string
): Promise<ConnectBrokerUidResult> {
  return apiClient<ConnectBrokerUidResult>('/users/connect-broker-uid', {
    method: 'POST',
    body: JSON.stringify({ exchangeUid, brokerSlug })
  });
}

/**
 * PUT /users/:userId/rebate-rate
 * Sets the rebate rate for a direct child user (F0→F1 or F1→F2).
 */
export async function updateChildRebateRate(
  targetUserId: string,
  newRate: number,
  reason?: string
): Promise<UpdateRebateRateResult> {
  return apiClient<UpdateRebateRateResult>(`/users/${targetUserId}/rebate-rate`, {
    method: 'PUT',
    body: JSON.stringify({ newRate: newRate.toString(), reason })
  });
}
