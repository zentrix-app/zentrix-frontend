import { ReferralStatus, UserTier, type AuthUser } from '@/lib/auth/types';
import type { ShellReferral } from './portal-shell-mock';

const NO_REFERRAL: ShellReferral = { kind: 'none' };
// IB tiers own a code; the audience is who they invite with it
const OWN_REFERRAL_AUDIENCE: Partial<Record<string, 'f1' | 'f2'>> = {
  [UserTier.F0]: 'f1',
  [UserTier.F1]: 'f2'
};

// Only real backend data is shown; missing code or status renders nothing
export function resolveReferral(user: AuthUser | null): ShellReferral {
  if (!user) return NO_REFERRAL;
  const audience = OWN_REFERRAL_AUDIENCE[user.tier];
  if (audience) {
    return user.referralCode ? { kind: 'own', code: user.referralCode, audience } : NO_REFERRAL;
  }
  if (user.referralStatus === ReferralStatus.UNLINKED) return { kind: 'unlinked' };
  if (user.referralStatus === ReferralStatus.LINKED && user.referralCode) {
    return {
      kind: 'linked',
      code: user.referralCode,
      since: user.createdAt?.slice(0, 10) || 'Active'
    };
  }
  return NO_REFERRAL;
}
