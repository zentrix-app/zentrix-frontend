import {
  AgentStatus,
  type AuthUser,
  type BackendProfileDto,
  normalizeTier,
  UserStatus,
  UserTier
} from '@/lib/auth/types';
import { subjectFromClaims, tierFromClaims, type ZentrixTokenClaims } from '@/lib/auth/jwt';

const FALLBACK_USER_NAME = 'User';

export function buildProfile(
  claims: ZentrixTokenClaims | null,
  fallbackEmail: string,
  backendProfile?: BackendProfileDto | null
): AuthUser {
  const email = backendProfile?.email || fallbackEmail;
  const tier = backendProfile?.role ? normalizeTier(backendProfile.role) : tierFromClaims(claims);
  // Unknown when the profile is unavailable; never default a user to unlinked
  const isLinked = backendProfile?.is_linked ?? (tier === UserTier.F0 ? true : undefined);
  const agentStatus: AgentStatus | undefined =
    isLinked === undefined ? undefined : isLinked ? AgentStatus.LINKED : AgentStatus.UNLINKED;

  return {
    id: subjectFromClaims(claims),
    email,
    name: backendProfile?.name || email.split('@')[0] || FALLBACK_USER_NAME,
    tier,
    status: UserStatus.ACTIVE,
    tenantId: backendProfile?.tenant_id || claims?.tenant_id,
    tenantUserId: backendProfile?.tenant_user_id || claims?.tenant_user_id,
    agentStatus,
    createdAt: backendProfile?.linked_at || undefined
  };
}
