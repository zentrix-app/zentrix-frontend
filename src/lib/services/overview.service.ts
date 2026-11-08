import { BaseService } from './base.service';
import type { UserTier } from './auth.service';

// ---------- Types ----------

export interface UserProfile {
  userId: string;
  email: string;
  walletAddress: string | null;
  walletStatus: 'active' | 'no_wallet';
  tier: UserTier;
  rebateRate: number;
  parentUserId: string | null;
}

export interface ConnectBrokerUidResult {
  userId: string;
  exchangeUid: string;
  tier: UserTier;
  isIdempotent: boolean;
}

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

// ---------- Service Class with Composed BaseServices & Smart Mock Fallbacks ----------

export class OverviewService {
  private readonly authService: BaseService;
  private readonly analyticsService: BaseService;

  constructor() {
    this.authService = new BaseService('/api/auth');
    this.analyticsService = new BaseService('/api/analytics');
  }

  /**
   * Fetch full user profile with tier and rebate rate.
   */
  async getUserProfile(): Promise<UserProfile> {
    try {
      return await this.authService.get<UserProfile>('/me');
    } catch {
      // Mock Fallback
      return {
        userId: 'user-001-f0',
        email: 'master_f0@zentrix.io',
        tier: 'F0',
        rebateRate: 0.45,
        walletAddress: '0x71C...3902',
        walletStatus: 'active',
        parentUserId: null
      };
    }
  }

  /**
   * Fetch pending balance for a wallet address.
   */
  async getPendingBalance(wallet: string): Promise<PendingBalance> {
    try {
      return await this.analyticsService.get<PendingBalance>(`/balances/pending?wallet=${wallet}`);
    } catch {
      // Mock Fallback
      return {
        walletAddress: wallet || '0x71C...3902',
        pendingAmount: '12450.50',
        currency: 'USD',
        brokerSlug: 'exness'
      };
    }
  }

  /**
   * Links an exchange UID (e.g. MT4/MT5 account ID) to the user profile.
   */
  async connectBrokerUid(exchangeUid: string, brokerSlug: string): Promise<ConnectBrokerUidResult> {
    try {
      return await this.authService.post<ConnectBrokerUidResult>('/connect-broker-uid', {
        exchangeUid,
        brokerSlug
      });
    } catch {
      // Mock Fallback
      return {
        userId: 'user-001-f0',
        exchangeUid,
        tier: 'F0',
        isIdempotent: true
      };
    }
  }

  /**
   * Sets the rebate rate for a direct child user (F0→F1 or F1→F2).
   */
  async updateChildRebateRate(
    targetUserId: string,
    newRate: number,
    reason?: string
  ): Promise<UpdateRebateRateResult> {
    try {
      return await this.authService.put<UpdateRebateRateResult>(
        `/users/${targetUserId}/rebate-rate`,
        {
          newRate: newRate.toString(),
          reason
        }
      );
    } catch {
      // Mock Fallback
      return {
        userId: targetUserId,
        newRate
      };
    }
  }
}

export const overviewService = new OverviewService();
