import { describe, expect, it } from 'bun:test';
import { normalizeTier, mapBackendUserToAuthUser } from '@/lib/auth/types';

describe('Auth Types & Tier Normalizer', () => {
  it('normalizes various role strings to proper UserTier', () => {
    expect(normalizeTier('F0')).toBe('F0');
    expect(normalizeTier('ROLE_F0')).toBe('F0');
    expect(normalizeTier('MASTER')).toBe('F0');
    expect(normalizeTier('f0')).toBe('F0');

    expect(normalizeTier('F1')).toBe('F1');
    expect(normalizeTier('ROLE_F1')).toBe('F1');
    expect(normalizeTier('SUB_IB')).toBe('F1');
    expect(normalizeTier('f1')).toBe('F1');

    expect(normalizeTier('F2')).toBe('F2');
    expect(normalizeTier('TRADER')).toBe('F2');
    expect(normalizeTier(null)).toBe('F2');
    expect(normalizeTier(undefined)).toBe('F2');
  });

  it('maps backend user with fallback name and leaves unknown referral status undefined', () => {
    const user = mapBackendUserToAuthUser({
      public_id: 'usr_unlinked',
      email: 'unlinked@zentrix.io'
    });

    expect(user.id).toBe('usr_unlinked');
    expect(user.name).toBe('User');
    expect(user.email).toBe('unlinked@zentrix.io');
    expect(user.tier).toBe('F2');
    expect(user.status).toBe('active');
    expect(user.referralStatus).toBeUndefined();
  });
});
