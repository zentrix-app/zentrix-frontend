import * as React from 'react';
import { ReferralStatus, UserTier, type AuthUser } from '@/lib/auth/types';

export type ShellReferral =
  | { kind: 'own'; code: string; audience: 'f1' | 'f2' }
  | { kind: 'linked'; code: string; since: string }
  | { kind: 'unlinked' }
  // Real code/status not known yet: render nothing rather than a placeholder code
  | { kind: 'none' };

const NO_REFERRAL: ShellReferral = { kind: 'none' };
const DATE_PREFIX_LENGTH = 10;
const ACTIVE_SINCE_FALLBACK = 'Active';
// IB tiers own a code; the audience is who they invite with it
const OWN_REFERRAL_AUDIENCE = new Map<string, 'f1' | 'f2'>([
  [UserTier.F0, 'f1'],
  [UserTier.F1, 'f2']
]);

// Only real auth-svc /me data is shown; missing code or unknown status renders nothing
export function resolveReferral(user: AuthUser | null): ShellReferral {
  if (!user) return NO_REFERRAL;
  const audience = OWN_REFERRAL_AUDIENCE.get(user.tier);
  if (audience) {
    return user.referralCode ? { kind: 'own', code: user.referralCode, audience } : NO_REFERRAL;
  }
  if (user.referralStatus === ReferralStatus.UNLINKED) return { kind: 'unlinked' };
  if (user.referralStatus === ReferralStatus.LINKED && user.referralCode) {
    return {
      kind: 'linked',
      code: user.referralCode,
      since: user.createdAt?.slice(0, DATE_PREFIX_LENGTH) || ACTIVE_SINCE_FALLBACK
    };
  }
  return NO_REFERRAL;
}

export function useShellReferral(user: AuthUser | null): ShellReferral {
  return React.useMemo(() => resolveReferral(user), [user]);
}
