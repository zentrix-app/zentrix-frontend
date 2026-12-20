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

  it('resolves server-side /api/wallet requests directly to BACKEND_API_URL when configured', async () => {
    const { BaseService } = await import('@/lib/services/base.service');
    const prevBackend = process.env.BACKEND_API_URL;
    const origFetch = globalThis.fetch;
    let capturedUrl = '';
    process.env.BACKEND_API_URL = 'https://staging-api.zentrix.cash';
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      capturedUrl = String(input);
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    }) as unknown as typeof fetch;

    try {
      const svc = new BaseService('/api/wallet');
      await svc.get('/trades/t1/u1', { limit: 100 });
      expect(capturedUrl).toBe(
        'https://staging-api.zentrix.cash/api/v1/wallet/trades/t1/u1?limit=100'
      );
    } finally {
      globalThis.fetch = origFetch;
      if (prevBackend === undefined) delete process.env.BACKEND_API_URL;
      else process.env.BACKEND_API_URL = prevBackend;
    }
  });
});
