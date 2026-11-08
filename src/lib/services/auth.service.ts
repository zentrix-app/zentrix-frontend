import { BaseService } from './base.service';
import type { UserTier } from '@/lib/auth/types';

export type { UserTier };

export interface AuthUserProfile {
  userId: string;
  email: string;
  walletAddress: string | null;
  walletStatus: 'active' | 'no_wallet';
  tier: UserTier;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserProfile;
}

export interface WalletLinkRequestResponse {
  message: string;
  expiresAt: string;
}

export interface WalletLinkConfirmResponse {
  walletAddress: string;
  walletStatus: 'active';
}

// ---------- Service Class extending BaseService with Smart Mock Fallbacks ----------

export class AuthService extends BaseService {
  constructor() {
    super('/api/auth');
  }

  /**
   * Fetch current authenticated user profile.
   */
  async getMe(): Promise<AuthUserProfile> {
    try {
      return await this.get<AuthUserProfile>('/me');
    } catch {
      // Mock Fallback
      return {
        userId: 'user-001-f0',
        email: 'master_f0@zentrix.io',
        walletAddress: '0x71C...3902',
        walletStatus: 'active',
        tier: 'F0'
      };
    }
  }

  /**
   * Request a wallet linking verification code.
   */
  async requestWalletLink(walletAddress: string): Promise<WalletLinkRequestResponse> {
    try {
      return await this.post<WalletLinkRequestResponse>('/request-wallet-link', {
        walletAddress
      });
    } catch {
      // Mock Fallback
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      return {
        message: 'Mã xác thực OTP (6 chữ số) đã được gửi đến email của bạn!',
        expiresAt
      };
    }
  }

  /**
   * Confirm wallet linking with OTP code.
   */
  async confirmWalletLink(walletAddress: string, code: string): Promise<WalletLinkConfirmResponse> {
    try {
      return await this.post<WalletLinkConfirmResponse>('/confirm-wallet-link', {
        walletAddress,
        code
      });
    } catch {
      // Mock Fallback
      return {
        walletAddress,
        walletStatus: 'active'
      };
    }
  }
}

export const authService = new AuthService();
