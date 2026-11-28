import {
  type AuthUser,
  type BackendProfileDto,
  normalizeTier,
  type ReferralStatus
} from '@/lib/auth/types';
import { subjectFromClaims, tierFromClaims, type ZentrixTokenClaims } from '@/lib/auth/jwt';

const FALLBACK_USER_NAME = 'User';
const FIRST_TIER = 'F0';
const SECOND_TIER = 'F2';

export function buildProfile(
  claims: ZentrixTokenClaims | null,
  fallbackEmail: string,
  backendProfile?: BackendProfileDto | null
): AuthUser {
  const email = backendProfile?.email || fallbackEmail;
  const tier = backendProfile?.role ? normalizeTier(backendProfile.role) : tierFromClaims(claims);
  const isLinked = backendProfile?.is_linked ?? tier === FIRST_TIER;
  const referralStatus: ReferralStatus = isLinked ? 'linked' : 'unlinked';
  const referralCode =
    tier === SECOND_TIER
      ? backendProfile?.parent_referral_code || undefined
      : backendProfile?.referral_code || undefined;

  return {
    id: subjectFromClaims(claims),
    email,
    name: backendProfile?.name || email.split('@')[0] || FALLBACK_USER_NAME,
    tier,
    status: 'active',
    tenantId: backendProfile?.tenant_id || claims?.tenant_id,
    tenantUserId: backendProfile?.tenant_user_id || claims?.tenant_user_id,
    referralCode,
    referralStatus,
    createdAt: backendProfile?.linked_at || undefined
  };
}
