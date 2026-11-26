export enum UserTierEnum {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}
export type UserTier = UserTierEnum | 'F0' | 'F1' | 'F2';
export const UserTier = UserTierEnum;

export enum UserStatusEnum {
  ACTIVE = 'active',
  BANNED = 'banned'
}
export type UserStatus = UserStatusEnum | 'active' | 'banned';
export const UserStatus = UserStatusEnum;

export enum ReferralStatusEnum {
  LINKED = 'linked',
  UNLINKED = 'unlinked'
}
export type ReferralStatus = ReferralStatusEnum | 'linked' | 'unlinked';
export const ReferralStatus = ReferralStatusEnum;

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  tier: UserTier;
  status: UserStatus;
  tenantId?: string;
  tenantUserId?: string;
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

// `data` of auth-svc POST /auth/login and /auth/token/refresh.
export interface AuthTokenBackendResponse {
  status: boolean;
  access_token: string;
  refresh_token: string;
}

// `data` of auth-svc GET /auth/me (user tokens only).
export interface BackendProfileDto {
  id: number;
  email: string;
  name: string;
  email_verified: boolean;
  status: string;
  role?: string;
  tenant_id?: string;
  tenant_user_id?: string;
  referral_code?: string;
  parent_referral_code?: string;
  linked_at?: string | null;
  is_linked?: boolean;
}

export interface BackendUserDto {
  public_id: string;
  name: string;
  email: string;
  created_at?: string;
  updated_at?: string;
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
  referralStatus?: ReferralStatus,
  tenantId?: string,
  tenantUserId?: string
): AuthUser {
  return {
    id: rawUser?.public_id || '',
    email: rawUser?.email || '',
    name: rawUser?.name || 'User',
    tier: normalizeTier(role),
    status: 'active',
    tenantId,
    tenantUserId,
    referralCode: referralCode || undefined,
    referralStatus: referralStatus || 'unlinked',
    createdAt: rawUser?.created_at
  };
}
