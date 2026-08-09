import { authClient } from '@/lib/api-client';
import type { UserTier } from '@/types/api/users';

// ---------- Types ----------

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

// ---------- Service Fetcher Methods with Smart Mock Fallbacks ----------

export const authService = {
  /**
   * Exchange Clerk session token for backend JWT.
   */
  loginWithClerkToken: async (clerkToken: string): Promise<LoginResponse> => {
    try {
      return await authClient.post<LoginResponse>('/login', { clerkToken });
    } catch {
      // Mock Fallback
      return {
        accessToken: 'mock_jwt_access_token_zentrix_900s',
        refreshToken: 'mock_jwt_refresh_token_zentrix',
        user: {
          userId: 'user-001-f0',
          email: 'master_f0@zentrix.io',
          walletAddress: '0x71C...3902',
          walletStatus: 'active',
          tier: 'f0'
        }
      };
    }
  },

  /**
   * Fetch current authenticated user profile.
   */
  getMe: async (): Promise<AuthUserProfile> => {
    try {
      return await authClient.get<AuthUserProfile>('/me');
    } catch {
      // Mock Fallback
      return {
        userId: 'user-001-f0',
        email: 'master_f0@zentrix.io',
        walletAddress: '0x71C...3902',
        walletStatus: 'active',
        tier: 'f0'
      };
    }
  },

  /**
   * Request a wallet linking verification code.
   */
  requestWalletLink: async (walletAddress: string): Promise<WalletLinkRequestResponse> => {
    try {
      return await authClient.post<WalletLinkRequestResponse>('/request-wallet-link', {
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
  },

  /**
   * Confirm wallet linking with OTP code.
   */
  confirmWalletLink: async (
    walletAddress: string,
    code: string
  ): Promise<WalletLinkConfirmResponse> => {
    try {
      return await authClient.post<WalletLinkConfirmResponse>('/confirm-wallet-link', {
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
};
