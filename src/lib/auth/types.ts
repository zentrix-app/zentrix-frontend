export enum UserTier {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}

export enum UserStatus {
  ACTIVE = 'active',
  BANNED = 'banned'
}

export enum ReferralStatus {
  LINKED = 'linked',
  UNLINKED = 'unlinked'
}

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

const TIER_BY_ROLE: ReadonlyMap<string, UserTier> = new Map([
  ['F0', UserTier.F0],
  ['ROLE_F0', UserTier.F0],
  ['MASTER', UserTier.F0],
  ['F1', UserTier.F1],
  ['ROLE_F1', UserTier.F1],
  ['SUB_IB', UserTier.F1]
]);

export function normalizeTier(role?: string | null): UserTier {
  return TIER_BY_ROLE.get(role?.toUpperCase() ?? '') ?? UserTier.F2;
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
    status: UserStatus.ACTIVE,
    tenantId,
    tenantUserId,
    referralCode: referralCode || undefined,
    referralStatus,
    createdAt: rawUser?.created_at
  };
}
