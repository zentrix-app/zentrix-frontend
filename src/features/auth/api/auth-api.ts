// ============================================================
// ZENTRIX CRM - Auth API
// Backend JWT exchange via Clerk token
// ============================================================

import { apiClient } from '@/lib/api-client';
import { queryOptions } from '@tanstack/react-query';
import type { UserTier } from '@/types/api/users';

// ---------- Response Types ----------

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserProfile;
}

export interface AuthUserProfile {
  userId: string;
  email: string;
  walletAddress: string | null;
  walletStatus: 'active' | 'no_wallet';
  tier: UserTier;
}

export interface WalletLinkRequestResponse {
  message: string;
  expiresAt: string;
}

export interface WalletLinkConfirmResponse {
  walletAddress: string;
  walletStatus: 'active';
}

// ---------- Mutations ----------

/**
 * Exchange Clerk session token for backend JWT.
 * Called once after Clerk sign-in via useAuthBootstrap.
 */
export async function loginWithClerkToken(clerkToken: string): Promise<LoginResponse> {
  return apiClient<LoginResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ clerkToken })
  });
}

/**
 * Request a wallet linking verification code (sent to email).
 */
export async function requestWalletLink(walletAddress: string): Promise<WalletLinkRequestResponse> {
  return apiClient<WalletLinkRequestResponse>('/auth/request-wallet-link', {
    method: 'POST',
    body: JSON.stringify({ walletAddress })
  });
}

/**
 * Confirm wallet linking with the received code.
 */
export async function confirmWalletLink(
  walletAddress: string,
  code: string
): Promise<WalletLinkConfirmResponse> {
  return apiClient<WalletLinkConfirmResponse>('/auth/confirm-wallet-link', {
    method: 'POST',
    body: JSON.stringify({ walletAddress, code })
  });
}

// ---------- Query Options ----------

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const
};

export function authMeQueryOptions() {
  return queryOptions<AuthUserProfile, Error>({
    queryKey: authKeys.me(),
    queryFn: () => apiClient<AuthUserProfile>('/auth/me'),
    staleTime: 5 * 60 * 1000 // 5 minutes
  });
}
