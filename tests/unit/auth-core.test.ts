import { describe, expect, it } from 'bun:test';
import { mapBackendUserToAuthUser } from '@/lib/auth/types';
import { isTokenExpired, type ZentrixTokenClaims } from '@/lib/auth/jwt';

describe('Auth Core Utilities', () => {
  it('correctly maps backend user response to AuthUser', () => {
    const backendResponse = {
      user: {
        public_id: 'usr_abc123',
        name: 'Nguyen Van A',
        email: 'user@zentrix.io',
        created_at: '2026-09-01T10:00:00Z'
      },
      token: {
        access_token: 'jwt_access_token',
        refresh_token: 'jwt_refresh_token',
        token_type: 'Bearer',
        expires_in: 900,
        refresh_expires_in: 2592000
      }
    };

    const user = mapBackendUserToAuthUser(backendResponse.user, 'f1', 'REF12345', 'linked');
    expect(user.id).toBe('usr_abc123');
    expect(user.name).toBe('Nguyen Van A');
    expect(user.email).toBe('user@zentrix.io');
    expect(user.tier).toBe('F1');
    expect(user.referralCode).toBe('REF12345');
    expect(user.referralStatus).toBe('linked');
  });

  it('defaults to F2 tier when role is missing or invalid (fail-closed)', () => {
    const user = mapBackendUserToAuthUser({
      public_id: 'usr_default',
      name: 'Default User',
      email: 'default@zentrix.io'
    });
    expect(user.tier).toBe('F2');
    expect(user.status).toBe('active');
  });

  describe('isTokenExpired utility (fail-closed)', () => {
    it('returns false for unexpired token with future exp', () => {
      const claims: ZentrixTokenClaims = {
        sub: 'usr_1',
        exp: Math.floor(Date.now() / 1000) + 3600
      };
      expect(isTokenExpired(claims)).toBe(false);
    });

    it('returns true for expired token with past exp', () => {
      const claims: ZentrixTokenClaims = {
        sub: 'usr_1',
        exp: Math.floor(Date.now() / 1000) - 60
      };
      expect(isTokenExpired(claims)).toBe(true);
    });

    it('returns true when claims is null (fail-closed)', () => {
      expect(isTokenExpired(null)).toBe(true);
    });

    it('returns true when claims has no exp field (fail-closed)', () => {
      const claims: ZentrixTokenClaims = {
        sub: 'usr_1'
      };
      expect(isTokenExpired(claims)).toBe(true);
    });
  });
});
