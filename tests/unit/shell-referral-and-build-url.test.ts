import { describe, expect, it } from 'bun:test';
import { resolveReferral } from '@/components/layout/sidebar/shell-referral';
import { buildUrl } from '@/lib/services/build-url';

describe('resolveReferral', () => {
  it('uses own-code defaults for F0 and F1', () => {
    expect(resolveReferral('F0', 'f0' as never)).toEqual({
      kind: 'own',
      code: 'ZENTRIX',
      audience: 'f1'
    });
    expect(resolveReferral('F1', 'f1' as never)).toEqual({
      kind: 'own',
      code: 'AGENT',
      audience: 'f2'
    });
  });

  it('returns unlinked for F2 without a code, linked when persona is f2 with code', () => {
    expect(resolveReferral('F2', 'f0' as never)).toEqual({ kind: 'unlinked' });
    const linked = resolveReferral(
      'F2',
      'f2' as never,
      {
        referralCode: 'ABC',
        createdAt: '2025-01-02T10:00:00Z'
      } as never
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
