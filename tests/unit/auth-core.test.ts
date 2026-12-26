import { describe, expect, it } from 'bun:test';
import { UserStatus, UserTier, ReferralStatus, mapBackendUserToAuthUser } from '@/lib/auth/types';
import {
  isTokenExpired,
  isValidJwtStructure,
  isValidToken,
  type ZentrixTokenClaims
} from '@/lib/auth/jwt';

const b64 = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString('base64url');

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

    const user = mapBackendUserToAuthUser(
      backendResponse.user,
      'f1',
      'REF12345',
      ReferralStatus.LINKED
    );
    expect(user.id).toBe('usr_abc123');
    expect(user.name).toBe('Nguyen Van A');
    expect(user.email).toBe('user@zentrix.io');
    expect(user.tier).toBe(UserTier.F1);
    expect(user.referralCode).toBe('REF12345');
    expect(user.referralStatus).toBe(ReferralStatus.LINKED);
  });

  it('defaults to F2 tier when role is missing or invalid (fail-closed)', () => {
    const user = mapBackendUserToAuthUser({
      public_id: 'usr_default',
      name: 'Default User',
      email: 'default@zentrix.io'
    });
    expect(user.tier).toBe(UserTier.F2);
    expect(user.status).toBe(UserStatus.ACTIVE);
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

  describe('JWT Security & Structure Verification', () => {
    it('isValidJwtStructure rejects malformed tokens without 3 segments', () => {
      expect(isValidJwtStructure('not-a-jwt')).toBe(false);
      expect(isValidJwtStructure('header.payload')).toBe(false);
      expect(isValidJwtStructure('header.payload.sig.extra')).toBe(false);
      expect(isValidJwtStructure('')).toBe(false);
    });

    it('isValidJwtStructure rejects tokens with algorithm none', () => {
      const noneHeader = b64({ alg: 'none', typ: 'JWT' });
      const payload = b64({ sub: 'user_1', exp: 9999999999 });
      const token = `${noneHeader}.${payload}.sig`;
      expect(isValidJwtStructure(token)).toBe(false);
    });

    it('isValidJwtStructure rejects tokens with empty signature', () => {
      const header = b64({ alg: 'RS256', typ: 'JWT' });
      const payload = b64({ sub: 'user_1', exp: 9999999999 });
      const token = `${header}.${payload}.`;
      expect(isValidJwtStructure(token)).toBe(false);
    });

    it('isValidJwtStructure accepts valid 3-part signed tokens', () => {
      const header = b64({ alg: 'RS256', typ: 'JWT' });
      const payload = b64({ sub: 'user_1', exp: 9999999999 });
      const token = `${header}.${payload}.validSignature`;
      expect(isValidJwtStructure(token)).toBe(true);
    });

    it('isValidToken validates expiry and identity claims', () => {
      const header = b64({ alg: 'RS256', typ: 'JWT' });
      const futureExp = Math.floor(Date.now() / 1000) + 3600;
      const pastExp = Math.floor(Date.now() / 1000) - 3600;

      // Valid token with sub
      const validToken = `${header}.${b64({ sub: 'user_1', exp: futureExp })}.sig`;
      expect(isValidToken(validToken)).toBe(true);

      // Expired token
      const expiredToken = `${header}.${b64({ sub: 'user_1', exp: pastExp })}.sig`;
      expect(isValidToken(expiredToken)).toBe(false);

      // Missing identity (no sub, user_id, admin_id)
      const noIdentityToken = `${header}.${b64({ role: 'F0', exp: futureExp })}.sig`;
      expect(isValidToken(noIdentityToken)).toBe(false);
    });
  });
});
