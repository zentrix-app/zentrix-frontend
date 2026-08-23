export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
  imageUrl?: string;
  tier: 'F0' | 'F1' | 'F2';
  referralCode?: string;
}

export interface ClerkUserLike {
  id: string;
  primaryEmailAddress?: { emailAddress: string } | null;
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
  publicMetadata?: {
    tier?: string;
    referralCode?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export function mapClerkUserToAuthUser(user: ClerkUserLike | null | undefined): AuthUser | null {
  if (!user) return null;

  const metadata = user.publicMetadata || {};
  const topLevelReferralCode = metadata.referralCode as string | undefined;

  return {
    id: user.id,
    email: user.primaryEmailAddress?.emailAddress || undefined,
    name: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || undefined,
    imageUrl: user.imageUrl || undefined,
    tier: (metadata.tier as 'F0' | 'F1' | 'F2') || 'F0',
    referralCode: topLevelReferralCode || undefined
  };
}
