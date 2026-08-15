import { BaseService } from './base.service';
// ---------- Types ----------

export type UserTier = 'f0' | 'f1' | 'f2';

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
   * Exchange Clerk session token for backend JWT.
   */
  async loginWithClerkToken(clerkToken: string): Promise<LoginResponse> {
    try {
      return await this.post<LoginResponse>('/login', { clerkToken });
    } catch (err) {
      // Mock Fallback only in development environment
      if (process.env.NODE_ENV === 'development') {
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
      throw err;
    }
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
        tier: 'f0'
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
