import * as React from 'react';
import type { AuthUser } from '@/lib/auth/types';
import type { PersonaTier, ViewPersona } from '@/lib/view-persona';

export type ShellReferral =
  | { kind: 'own'; code: string; audience: 'f1' | 'f2' }
  | { kind: 'linked'; code: string; since: string }
  | { kind: 'unlinked' };

const OWN_REFERRAL_DEFAULTS = new Map<string, { code: string; audience: 'f1' | 'f2' }>([
  ['F0', { code: 'ZENTRIX', audience: 'f1' }],
  ['F1', { code: 'AGENT', audience: 'f2' }]
]);
const DATE_PREFIX_LENGTH = 10;

export function resolveReferral(
  tier: PersonaTier,
  persona: ViewPersona,
  user?: AuthUser | null,
  initialUser?: AuthUser | null
): ShellReferral {
  const ownDefaults = OWN_REFERRAL_DEFAULTS.get(tier);
  if (ownDefaults) {
    return {
      kind: 'own',
      code: user?.referralCode || ownDefaults.code,
      audience: ownDefaults.audience
    };
  }
  const isLinked = user?.referralStatus === 'linked' || persona === 'f2';
  const code = user?.referralCode || initialUser?.referralCode;
  if (isLinked && code) {
    return {
      kind: 'linked',
      code,
      since:
        user?.createdAt?.slice(0, DATE_PREFIX_LENGTH) ||
        initialUser?.createdAt?.slice(0, DATE_PREFIX_LENGTH) ||
        'Active'
    };
  }
  return { kind: 'unlinked' };
}

export function useShellReferral(
  tier: PersonaTier,
  persona: ViewPersona,
  user?: AuthUser | null,
  initialUser?: AuthUser | null
): ShellReferral {
  return React.useMemo(
    () => resolveReferral(tier, persona, user, initialUser),
    [tier, user, initialUser, persona]
  );
}
