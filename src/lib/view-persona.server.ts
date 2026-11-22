import { cookies } from 'next/headers';
import { AUTH_COOKIES } from '@/lib/auth/constants';
import { decodeTokenClaims, isTokenExpired, tierFromClaims } from '@/lib/auth/jwt';
import { ViewPersona, PersonaTier } from './view-persona';
import type { AuthUser } from '@/lib/auth/types';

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
  return {
    id: stored.id || String(claims.user_id || claims.sub || ''),
    email: stored.email || '',
    name: stored.name || (tier === 'F0' ? 'Master IB' : tier === 'F1' ? 'Sub IB' : 'Trader'),
    tier,
    status: 'active',
    tenantId: claims.tenant_id,
    tenantUserId: claims.tenant_user_id,
    referralCode: stored.referralCode,
    referralStatus: stored.referralStatus || 'unlinked'
  };
}

export async function getViewPersona(): Promise<ViewPersona> {
  const user = await getServerAuthUser();
  if (!user) return ViewPersona.F0;

  if (user.tier === 'F0') return ViewPersona.F0;
  if (user.tier === 'F1') return ViewPersona.F1;
  return user.referralStatus === 'unlinked' ? ViewPersona.F2_UNLINKED : ViewPersona.F2;
}

export async function getServerUserTier(): Promise<PersonaTier> {
  const user = await getServerAuthUser();
  return (user?.tier as PersonaTier) || 'F0';
}
