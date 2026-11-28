import { SERVICE_CONFIGS } from '@/lib/gateway/constants';
import { isAdminToken, tierFromClaims, type ZentrixTokenClaims } from './jwt';
import { normalizeTier, ReferralStatus, UserTier, type AuthUser } from './types';

export type ReferralInfo = Pick<AuthUser, 'referralCode' | 'referralStatus'>;

// `data` of wallet-svc GET /tree/me (dto.TreeMeResponse); identity comes from the JWT only.
export interface TreeMeDto {
  tenant_id: string;
  tenant_user_id: string;
  role: string;
  referral_code: string | null;
  parent_tenant_user_id: string | null;
  linked_at: string | null;
}

const TREE_ME_PATH = '/tree/me';
// Tiers whose upline link is meaningful (F0 is the tree root)
const LINKABLE_TIERS = new Set<string>([UserTier.F1, UserTier.F2]);
// Tiers that own an invite code
const CODE_OWNER_TIERS = new Set<string>([UserTier.F0, UserTier.F1]);

// Any tenant member (F0/F1/F2) can read their own node; admin tokens carry no tenant claims
export function canFetchReferralInfo(claims: ZentrixTokenClaims | null): boolean {
  return !!claims && !isAdminToken(claims) && !!claims.tenant_id && !!claims.tenant_user_id;
}

// Whether the stored referral info is incomplete or may still change (unlinked can become linked)
export function needsReferralRefresh(
  info: ReferralInfo,
  claims: ZentrixTokenClaims | null
): boolean {
  if (!canFetchReferralInfo(claims)) return false;
  const tier = tierFromClaims(claims);
  if (CODE_OWNER_TIERS.has(tier) && !info.referralCode) return true;
  return LINKABLE_TIERS.has(tier) && info.referralStatus !== ReferralStatus.LINKED;
}

export function toReferralInfo(node: TreeMeDto, fallbackTier: string): ReferralInfo {
  const tier = node.role ? normalizeTier(node.role) : fallbackTier;
  const info: ReferralInfo = {};
  if (CODE_OWNER_TIERS.has(tier) && node.referral_code) info.referralCode = node.referral_code;
  if (LINKABLE_TIERS.has(tier)) {
    info.referralStatus =
      node.parent_tenant_user_id || node.linked_at
        ? ReferralStatus.LINKED
        : ReferralStatus.UNLINKED;
  }
  return info;
}

// Caller's own code and link status from wallet-svc; {} when unknown, never a placeholder
export async function fetchReferralInfo(
  accessToken: string,
  claims: ZentrixTokenClaims | null
): Promise<ReferralInfo> {
  if (!claims || !canFetchReferralInfo(claims)) return {};
  const config = SERVICE_CONFIGS.WALLET;
  const headers = new Headers({ Authorization: `Bearer ${accessToken}` });
  if (config.apiKeyHeader && config.apiKey) headers.set(config.apiKeyHeader, config.apiKey);

  try {
    const res = await fetch(`${config.baseUrl}${config.prefix}${TREE_ME_PATH}`, {
      headers,
      cache: 'no-store'
    });
    if (!res.ok) return {};
    const json = await res.json().catch(() => null);
    const node: TreeMeDto | undefined = json?.data;
    return node && typeof node === 'object' ? toReferralInfo(node, tierFromClaims(claims)) : {};
  } catch {
    return {};
  }
}
