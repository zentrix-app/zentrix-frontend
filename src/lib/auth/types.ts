export enum UserTier {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}

export enum UserStatus {
  ACTIVE = 'active',
  BANNED = 'banned'
}

/** Whether the broker placed the member under an agent. */
export enum AgentStatus {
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
  // Name of the member's broker, from the backend
  brokerName?: string;
  agentStatus?: AgentStatus;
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
  tenant_name?: string;
  tenant_user_id?: string;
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
  agentStatus?: AgentStatus,
  tenantId?: string,
  tenantUserId?: string
): AuthUser {
  return {
    id: rawUser?.public_id || '',
    email: rawUser?.email || '',
    name: rawUser?.name || '',
    tier: normalizeTier(role),
    status: UserStatus.ACTIVE,
    tenantId,
    tenantUserId,
    agentStatus,
    createdAt: rawUser?.created_at
  };
}
