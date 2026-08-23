export interface LinkedExchangeDetail {
  isLinked: boolean;
  exchangeUid?: string;
  referralCode?: string;
  linkedAt?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  tier: 'F0' | 'F1' | 'F2';
  linkedExchanges: Record<string, LinkedExchangeDetail>;
}

export interface ClerkUserLike {
  id?: string;
  primaryEmailAddress?: { emailAddress?: string } | null;
  emailAddresses?: Array<{ emailAddress?: string }>;
  fullName?: string | null;
  firstName?: string | null;
  imageUrl?: string;
  publicMetadata?: {
    tier?: string;
    referralCode?: string;
    linkedExchanges?: Record<string, LinkedExchangeDetail>;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export function mapClerkUserToAuthUser(
  clerkUser: ClerkUserLike | null | undefined | unknown
): AuthUser | null {
  if (!clerkUser || typeof clerkUser !== 'object') return null;

  const user = clerkUser as ClerkUserLike;
  const metadata = user.publicMetadata || {};
  const linkedExchanges = (metadata.linkedExchanges as Record<string, LinkedExchangeDetail>) || {};

  const topLevelReferralCode = metadata.referralCode as string | undefined;

  return {
    id: user.id || '',
    email: user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress || '',
    name: user.fullName || user.firstName || 'User',
    avatarUrl: user.imageUrl,
    tier: (metadata.tier as 'F0' | 'F1' | 'F2') || 'F0',
    linkedExchanges: {
      ...linkedExchanges,
      default: {
        isLinked: true,
        referralCode: topLevelReferralCode
      }
    }
  };
}
