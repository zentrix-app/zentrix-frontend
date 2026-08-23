import { describe, expect, it } from 'bun:test';
import { mapClerkUserToAuthUser, type ClerkUserLike } from '../types';

describe('Auth Abstraction - mapClerkUserToAuthUser', () => {
  it('returns null for null or undefined user', () => {
    expect(mapClerkUserToAuthUser(null)).toBeNull();
    expect(mapClerkUserToAuthUser(undefined)).toBeNull();
  });

  it('maps full Clerk user data and publicMetadata to AuthUser', () => {
    const rawClerkUser: ClerkUserLike = {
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

    expect(authUser).not.toBeNull();
    expect(authUser?.id).toBe('user_123');
    expect(authUser?.email).toBe('user@zentrix.io');
    expect(authUser?.name).toBe('Crypto Trader');
    expect(authUser?.imageUrl).toBe('https://zentrix.io/avatar.png');
    expect(authUser?.tier).toBe('F1');
    expect(authUser?.referralCode).toBe('REF_123');
  });

  it('defaults tier to F0 when publicMetadata.tier is missing', () => {
    const rawClerkUser: ClerkUserLike = {
      id: 'user_456',
      primaryEmailAddress: { emailAddress: 'trader@zentrix.io' },
      fullName: 'John Doe'
    };

    const authUser = mapClerkUserToAuthUser(rawClerkUser);

    expect(authUser).not.toBeNull();
    expect(authUser?.id).toBe('user_456');
    expect(authUser?.tier).toBe('F0');
    expect(authUser?.referralCode).toBeUndefined();
  });

  it('constructs name from firstName and lastName when fullName is missing', () => {
    const rawClerkUser: ClerkUserLike = {
      id: 'user_789',
      firstName: 'Alice',
      lastName: 'Smith',
      publicMetadata: {
        tier: 'F2',
        referralCode: 'ALICE_VIP'
      }
    };

    const authUser = mapClerkUserToAuthUser(rawClerkUser);

    expect(authUser).not.toBeNull();
    expect(authUser?.name).toBe('Alice Smith');
    expect(authUser?.tier).toBe('F2');
    expect(authUser?.referralCode).toBe('ALICE_VIP');
  });

  it('handles user with top-level referralCode in metadata gracefully', () => {
    const rawClerkUser: ClerkUserLike = {
      id: 'user_ref',
      primaryEmailAddress: { emailAddress: 'referral@zentrix.io' },
      publicMetadata: {
        tier: 'F0',
        referralCode: 'REF_TOP_LEVEL'
      }
    };

    const authUser = mapClerkUserToAuthUser(rawClerkUser);

    expect(authUser).not.toBeNull();
    expect(authUser?.tier).toBe('F0');
    expect(authUser?.referralCode).toBe('REF_TOP_LEVEL');
  });
});
