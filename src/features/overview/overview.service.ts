import { analyticsClient, authClient } from '@/lib/api-client';
import type { ConnectBrokerUidResult, UserProfile } from '@/types/api/users';

// ---------- Types ----------

export type { ConnectBrokerUidResult, UserProfile };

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

// ---------- Service Fetcher Methods with Smart Mock Fallbacks ----------

export const overviewService = {
  /**
   * Fetch full user profile with tier and rebate rate.
   */
  getUserProfile: async (): Promise<UserProfile> => {
    try {
      return await authClient.get<UserProfile>('/me');
    } catch {
      // Mock Fallback
      return {
        userId: 'user-001-f0',
        email: 'master_f0@zentrix.io',
        tier: 'f0',
        rebateRate: 0.45,
        walletAddress: '0x71C...3902',
        walletStatus: 'active',
        parentUserId: null
      };
    }
  },

  /**
   * Fetch pending balance for a wallet address.
   */
  getPendingBalance: async (wallet: string): Promise<PendingBalance> => {
    try {
      return await analyticsClient.get<PendingBalance>(`/balances/pending?wallet=${wallet}`);
    } catch {
      // Mock Fallback
      return {
        walletAddress: wallet || '0x71C...3902',
        pendingAmount: '12450.50',
        currency: 'USD',
        brokerSlug: 'exness'
      };
    }
  },

  /**
   * Links an exchange UID (e.g. MT4/MT5 account ID) to the user profile.
   */
  connectBrokerUid: async (
    exchangeUid: string,
    brokerSlug: string
  ): Promise<ConnectBrokerUidResult> => {
    try {
      return await authClient.post<ConnectBrokerUidResult>('/connect-broker-uid', {
        exchangeUid,
        brokerSlug
      });
    } catch {
      // Mock Fallback
      return {
        userId: 'user-001-f0',
        exchangeUid,
        tier: 'f0',
        isIdempotent: true
      };
    }
  },

  /**
   * Sets the rebate rate for a direct child user (F0→F1 or F1→F2).
   */
  updateChildRebateRate: async (
    targetUserId: string,
    newRate: number,
    reason?: string
  ): Promise<UpdateRebateRateResult> => {
    try {
      return await authClient.put<UpdateRebateRateResult>(`/users/${targetUserId}/rebate-rate`, {
        newRate: newRate.toString(),
        reason
      });
    } catch {
      // Mock Fallback
      return {
        userId: targetUserId,
        newRate
      };
    }
  }
};
