import { cookies } from 'next/headers';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import { decodeTokenClaims, isTokenExpired, tierFromClaims } from '@/lib/auth/jwt';
import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { ViewPersona, PersonaTier, parsePersonaTier } from './view-persona';
import { ReferralStatus, UserStatus, UserTier, type AuthUser } from '@/lib/auth/types';

const DEFAULT_NAME_BY_TIER: Record<UserTier, string> = {
  [UserTier.F0]: 'Master IB',
  [UserTier.F1]: 'Sub IB',
  [UserTier.F2]: 'Trader'
};
const KNOWN_REFERRAL_STATUSES = new Set<string>([ReferralStatus.LINKED, ReferralStatus.UNLINKED]);

function parseReferralStatus(value: unknown): ReferralStatus | undefined {
  return typeof value === 'string' && KNOWN_REFERRAL_STATUSES.has(value)
    ? (value as ReferralStatus)
    : undefined;
}

export async function getServerAuthUser(): Promise<AuthUser | null> {
  let token: string | undefined;
  let profileRaw: string | undefined;

  try {
    const store = await cookies();
    token = store.get(AUTH_COOKIES.ACCESS_TOKEN)?.value;
    profileRaw = store.get(AUTH_COOKIES.USER_PROFILE)?.value;
  } catch {
    // If called outside Next.js request lifecycle (e.g. during build or unit tests), safely return null
    return null;
  }

  const claims = decodeTokenClaims(token);
  if (!claims || isTokenExpired(claims)) return null;

  let stored: Partial<AuthUser> = {};
  try {
    if (profileRaw) stored = JSON.parse(profileRaw);
  } catch {
    // Ignore malformed profile cookie
  }

  const tier = tierFromClaims(claims);

  if (
    token &&
    (stored.referralStatus !== ReferralStatus.LINKED ||
      (tier === UserTier.F2 && !stored.referralCode))
  ) {
    try {
      const authBase =
        SERVICE_CONFIGS.AUTH.baseUrl + (SERVICE_CONFIGS.AUTH.prefix || '/api/v1/auth');
      const res = await fetch(`${authBase}/me`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store'
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        const data = json?.data;
        if (data) {
          const isLinked = data.is_linked ?? (tier === UserTier.F0 ? true : undefined);
          if (isLinked !== undefined) {
            stored.referralStatus = isLinked ? ReferralStatus.LINKED : ReferralStatus.UNLINKED;
          }
          stored.referralCode =
            tier === UserTier.F2 ? data.parent_referral_code : data.referral_code;
          if (data.name) stored.name = data.name;
          if (data.linked_at) stored.createdAt = data.linked_at;
        }
      }
    } catch {
      // Fallback gracefully to stored values
    }
  }

  return {
    id: stored.id || String(claims.user_id || claims.sub || ''),
    email: stored.email || '',
    name: stored.name || DEFAULT_NAME_BY_TIER[tier],
    tier,
    status: UserStatus.ACTIVE,
    tenantId: claims.tenant_id,
    tenantUserId: claims.tenant_user_id,
    referralCode: stored.referralCode || undefined,
    // Undefined means unknown; never default to unlinked
    referralStatus: parseReferralStatus(stored.referralStatus),
    createdAt: stored.createdAt
  };
}

export async function getViewPersona(): Promise<ViewPersona> {
  const user = await getServerAuthUser();
  if (!user) return ViewPersona.F0;

  if (user.tier === UserTier.F0) return ViewPersona.F0;
  if (user.tier === UserTier.F1) return ViewPersona.F1;
  return user.referralStatus === ReferralStatus.UNLINKED ? ViewPersona.F2_UNLINKED : ViewPersona.F2;
}

export async function getServerUserTier(): Promise<PersonaTier> {
  const user = await getServerAuthUser();
  return parsePersonaTier(user?.tier) ?? PersonaTier.F0;
}
