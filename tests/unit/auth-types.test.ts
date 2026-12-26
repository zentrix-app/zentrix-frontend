import { describe, expect, it } from 'bun:test';
import { UserStatus, UserTier, normalizeTier, mapBackendUserToAuthUser } from '@/lib/auth/types';

describe('Auth Types & Tier Normalizer', () => {
  it('normalizes various role strings to proper UserTier', () => {
    expect(normalizeTier('F0')).toBe(UserTier.F0);
    expect(normalizeTier('ROLE_F0')).toBe(UserTier.F0);
    expect(normalizeTier('MASTER')).toBe(UserTier.F0);
    expect(normalizeTier('f0')).toBe(UserTier.F0);

    expect(normalizeTier('F1')).toBe(UserTier.F1);
    expect(normalizeTier('ROLE_F1')).toBe(UserTier.F1);
    expect(normalizeTier('SUB_IB')).toBe(UserTier.F1);
    expect(normalizeTier('f1')).toBe(UserTier.F1);

    expect(normalizeTier('F2')).toBe(UserTier.F2);
    expect(normalizeTier('TRADER')).toBe(UserTier.F2);
    expect(normalizeTier(null)).toBe(UserTier.F2);
    expect(normalizeTier(undefined)).toBe(UserTier.F2);
  });

  it('maps backend user with fallback name and leaves unknown referral status undefined', () => {
    const user = mapBackendUserToAuthUser({
      public_id: 'usr_unlinked',
      email: 'unlinked@zentrix.io'
    });

    expect(user.id).toBe('usr_unlinked');
    expect(user.name).toBe('User');
    expect(user.email).toBe('unlinked@zentrix.io');
    expect(user.tier).toBe(UserTier.F2);
    expect(user.status).toBe(UserStatus.ACTIVE);
    expect(user.referralStatus).toBeUndefined();
  });
});
