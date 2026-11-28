import { ApiError } from '@/lib/services/base.service';

export enum LinkReferralErrorEnum {
  EMPTY = 'empty',
  NOT_FOUND = 'notFound',
  MASTER = 'master',
  SELF = 'self',
  DOWNLINE = 'downline',
  TRADER_CODE = 'traderCode',
  ALREADY_LINKED = 'alreadyLinked',
  GENERIC = 'generic'
}

export const LINK_ERROR_KEY: Record<LinkReferralErrorEnum, string> = {
  [LinkReferralErrorEnum.EMPTY]: 'errorEmpty',
  [LinkReferralErrorEnum.NOT_FOUND]: 'errorNotFound',
  [LinkReferralErrorEnum.MASTER]: 'errorMaster',
  [LinkReferralErrorEnum.SELF]: 'errorSelf',
  [LinkReferralErrorEnum.DOWNLINE]: 'errorDownline',
  [LinkReferralErrorEnum.TRADER_CODE]: 'errorTraderCode',
  [LinkReferralErrorEnum.ALREADY_LINKED]: 'errorAlreadyLinked',
  [LinkReferralErrorEnum.GENERIC]: 'errorGeneric'
};

// Fragments of wallet-svc tree_service.go error messages
const BACKEND_ERROR_PATTERNS: ReadonlyArray<[RegExp, LinkReferralErrorEnum]> = [
  [/referral code does not exist/i, LinkReferralErrorEnum.NOT_FOUND],
  [/cannot change upline|already linked/i, LinkReferralErrorEnum.ALREADY_LINKED],
  [/cannot link to self/i, LinkReferralErrorEnum.SELF],
  [/cannot link to a downline/i, LinkReferralErrorEnum.DOWNLINE],
  [/F2 has no referral code/i, LinkReferralErrorEnum.TRADER_CODE],
  [/\bF0\b/, LinkReferralErrorEnum.MASTER]
];

export function normalizeReferralCode(input: string): string {
  return input.trim().toUpperCase();
}

export function mapLinkReferralError(error: unknown): LinkReferralErrorEnum {
  const texts =
    error instanceof ApiError
      ? [error.message, error.error ?? '']
      : [error instanceof Error ? error.message : ''];
  for (const [pattern, code] of BACKEND_ERROR_PATTERNS) {
    if (texts.some((text) => pattern.test(text))) return code;
  }
  return LinkReferralErrorEnum.GENERIC;
}

export interface LinkedProfileSync {
  refreshUser: (options: { referral: boolean }) => Promise<void>;
  refreshRoute: () => void;
}

// Re-read the link status into the profile cookie, then re-render server components
export async function syncProfileAfterLink({ refreshUser, refreshRoute }: LinkedProfileSync) {
  await refreshUser({ referral: true });
  refreshRoute();
}
