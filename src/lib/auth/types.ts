export type UserTier = 'F0' | 'F1' | 'F2';
export type UserStatus = 'active' | 'banned';
export type ReferralStatus = 'linked' | 'unlinked';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  tier: UserTier;
  status: UserStatus;
  referralCode?: string;
  referralStatus?: ReferralStatus;
  createdAt?: string;
}

export interface RegisterRequestPayload {
  name: string;
  email: string;
  password: string;
  referralCode?: string;
}

export interface LoginRequestPayload {
  email: string;
  password: string;
}

export interface AuthTokenBackendResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  refresh_expires_in: number;
}

export interface BackendUserDto {
  public_id: string;
  name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
}

export interface AuthUserBackendResponse {
  user: BackendUserDto;
  token: AuthTokenBackendResponse;
}

export function normalizeTier(role?: string | null): UserTier {
  if (!role) return 'F2';
  const upper = role.toUpperCase();
  if (upper === 'F0' || upper === 'ROLE_F0' || upper === 'MASTER') return 'F0';
  if (upper === 'F1' || upper === 'ROLE_F1' || upper === 'SUB_IB') return 'F1';
  return 'F2';
}

export function mapBackendUserToAuthUser(
  rawUser: Partial<BackendUserDto> | null | undefined,
  role?: string,
  referralCode?: string,
  referralStatus?: ReferralStatus
): AuthUser {
  return {
    id: rawUser?.public_id || '',
    email: rawUser?.email || '',
    name: rawUser?.name || 'User',
    tier: normalizeTier(role),
    status: 'active',
    referralCode: referralCode || undefined,
    referralStatus: referralStatus || 'unlinked',
    createdAt: rawUser?.created_at
  };
}
