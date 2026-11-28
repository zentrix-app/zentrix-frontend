import { describe, expect, it } from 'bun:test';
import { resolveReferral } from '@/components/layout/sidebar/shell-referral';
import { buildUrl } from '@/lib/services/build-url';

const user = (over: Record<string, unknown>) =>
  ({ id: '1', email: 'a@b.c', name: 'A', status: 'active', ...over }) as never;

describe('resolveReferral', () => {
  it('uses only the real own code for F0 and F1, never a placeholder', () => {
    expect(resolveReferral(user({ tier: 'F0', referralCode: 'REAL0' }))).toEqual({
      kind: 'own',
      code: 'REAL0',
      audience: 'f1'
    });
    expect(resolveReferral(user({ tier: 'F1', referralCode: 'REAL1' }))).toEqual({
      kind: 'own',
      code: 'REAL1',
      audience: 'f2'
    });
    expect(resolveReferral(user({ tier: 'F0' }))).toEqual({ kind: 'none' });
    expect(resolveReferral(null)).toEqual({ kind: 'none' });
  });

  it('maps F2 status from auth-svc; unknown status is never unlinked', () => {
    expect(resolveReferral(user({ tier: 'F2', referralStatus: 'unlinked' }))).toEqual({
      kind: 'unlinked'
    });
    expect(resolveReferral(user({ tier: 'F2' }))).toEqual({ kind: 'none' });
    const linked = resolveReferral(
      user({
        tier: 'F2',
        referralStatus: 'linked',
        referralCode: 'ABC',
        createdAt: '2025-01-02T10:00:00Z'
      })
    );
    expect(linked).toEqual({ kind: 'linked', code: 'ABC', since: '2025-01-02' });
  });
});

describe('buildUrl', () => {
  it('serializes params, skipping nullish, and appends to existing query', () => {
    const url = buildUrl('/api/x', 'items', { a: 1, b: undefined, c: null, d: 'z' });
    expect(url.endsWith('/api/x/items?a=1&d=z')).toBe(true);
    expect(buildUrl('/api/x', '/api/y?q=1', { a: 2 }).endsWith('/api/y?q=1&a=2')).toBe(true);
  });
});
