import { describe, expect, it } from 'bun:test';
import { mapBackendUserToAuthUser, AuthUser } from '@/lib/auth/types';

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
});
