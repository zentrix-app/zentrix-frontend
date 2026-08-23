import { describe, expect, it } from 'bun:test';
import { mapClerkUserToAuthUser } from '@/lib/auth/types';

describe('Auth User Mapper', () => {
  it('maps Clerk user data and publicMetadata to unified AuthUser', () => {
    const rawClerkUser = {
      id: 'user_123',
      primaryEmailAddress: { emailAddress: 'user@zentrix.io' },
      fullName: 'Crypto Trader',
      imageUrl: 'https://zentrix.io/avatar.png',
      publicMetadata: {
        tier: 'F1',
        referralCode: 'REF_123'
      }
    };

    const authUser = mapClerkUserToAuthUser(rawClerkUser);

    expect(authUser?.id).toBe('user_123');
    expect(authUser?.email).toBe('user@zentrix.io');
    expect(authUser?.tier).toBe('F1');
    expect(authUser?.referralCode).toBe('REF_123');
  });

  it('handles user with top-level referralCode gracefully', () => {
    const rawClerkUser = {
      id: 'user_456',
      primaryEmailAddress: { emailAddress: 'trader@zentrix.io' },
      publicMetadata: {
        tier: 'F0',
        referralCode: 'REF_TOP_LEVEL'
      }
    };

    const authUser = mapClerkUserToAuthUser(rawClerkUser);
    expect(authUser?.tier).toBe('F0');
    expect(authUser?.referralCode).toBe('REF_TOP_LEVEL');
  });
});
