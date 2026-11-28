import { afterEach, describe, expect, it, mock } from 'bun:test';
import { networkService, NetworkService } from '@/features/network/service';
import {
  networkKeys,
  useNetworkOverview,
  useBranchOverview,
  useSetR1,
  useSetR2,
  useLinkReferral
} from '@/features/network/queries';

// wallet-svc response wrapped by the BFF gateway
function envelope(data: unknown, status = 200): Response {
  const body =
    status === 200
      ? { success: true, data: { status_code: 200, message: 'OK', data } }
      : { success: false, error: { message: 'tree unavailable', status } };
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

describe('NetworkService & React Query Keys', () => {
  it('correctly initializes NetworkService instance', () => {
    expect(networkService).toBeInstanceOf(NetworkService);
  });

  it('generates consistent network query keys', () => {
    expect(networkKeys.all).toEqual(['network']);
    expect(networkKeys.overview('sim', 'f0-usr')).toEqual(['network', 'overview', 'sim', 'f0-usr']);
    expect(networkKeys.overview()).toEqual(['network', 'overview']);
    expect(networkKeys.branch('sim', 'f1-usr')).toEqual(['network', 'branch', 'sim', 'f1-usr']);
    expect(networkKeys.branch()).toEqual(['network', 'branch']);
    expect(networkKeys.history('sim', 'p-usr')).toEqual(['network', 'history', 'sim', 'p-usr']);
  });

  it('exports all network hooks as functions', () => {
    expect(typeof useNetworkOverview).toBe('function');
    expect(typeof useBranchOverview).toBe('function');
    expect(typeof useSetR1).toBe('function');
    expect(typeof useSetR2).toBe('function');
    expect(typeof useLinkReferral).toBe('function');
  });

  describe('overview mapping from the wallet-svc envelope', () => {
    const originalFetch = globalThis.fetch;
    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    it('maps the F0 tree, R1/R2 agreements and history', async () => {
      const urls: string[] = [];
      globalThis.fetch = mock(async (url: string | URL | Request) => {
        const u = String(url);
        urls.push(u);
        if (u.includes('/tree/')) {
          return envelope({
            viewer: { id: 'f0', user_name: 'Minh Nguyen', referral_code: 'F0CODE' },
            downlines: [
              {
                id: 'f1-a',
                role: 'F1',
                user_name: 'An Tran',
                referral_code: 'F1A',
                total_lots: '12.5'
              },
              { id: 'f1-b', role: 'F1', user_name: 'Binh Le' },
              {
                id: 'f2-x',
                role: 'F2',
                parent_tenant_user_id: 'f1-a',
                user_name: 'Xuan Do',
                total_lots: '3'
              }
            ],
            unlinked: [{ id: 'u-1', user_name: 'Unlinked One' }]
          });
        }
        if (u.includes('/agreements/r1/t/f0/f1-a')) return envelope({ rate: '72.50' });
        if (u.includes('/agreements/r2/t/f1-a')) return envelope({ rate: '35' });
        if (u.includes('/agreements/history/')) return envelope([]);
        return envelope(null, 404);
      }) as unknown as typeof fetch;

      const overview = await networkService.getNetworkOverview('t', 'f0');
      expect(urls.some((u) => u.endsWith('/api/wallet/tree/t/f0'))).toBe(true);
      expect(overview.stats).toMatchObject({ members: 5, f1Agents: 2, f2Traders: 1, unlinked: 1 });

      const [a, b] = overview.agents;
      expect(a).toMatchObject({
        id: 'f1-a',
        code: 'F1A',
        r1: 72.5,
        r2: 35,
        lots: 12.5,
        traderCount: 1
      });
      expect(a.traders[0]).toMatchObject({ id: 'f2-x', lots: 3 });
      // No agreement on record: shown as "no deal", never a made-up 70%
      expect(b.r1).toBeNull();
      expect(b.history).toEqual([]);
      expect(overview.unlinked[0].id).toBe('u-1');
    });

    it('propagates a tree failure instead of returning an empty network', async () => {
      globalThis.fetch = mock(async () => envelope(null, 503)) as unknown as typeof fetch;
      await expect(networkService.getNetworkOverview('t', 'f0')).rejects.toThrow(
        'tree unavailable'
      );
      await expect(networkService.getBranchOverview('t', 'f1')).rejects.toThrow('tree unavailable');
    });
  });

  describe('referral code and auth forwarding', () => {
    const originalFetch = globalThis.fetch;
    afterEach(() => {
      globalThis.fetch = originalFetch;
    });

    function mockTree(viewer: Record<string, unknown>) {
      const fetchMock = mock(async (url: string | URL | Request) => {
        const body = String(url).includes('/tree/')
          ? { success: true, data: { viewer, downlines: [] } }
          : { success: false, error: { message: 'nope', status: 404 } };
        return new Response(JSON.stringify(body), {
          status: String(url).includes('/tree/') ? 200 : 404,
          headers: { 'Content-Type': 'application/json' }
        });
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      return fetchMock;
    }

    it('uses the backend viewer code and never a seed code', async () => {
      mockTree({ referral_code: 'REAL-F1', user_name: 'Real F1' });
      const branch = await networkService.getBranchOverview('t', 'tu-f1');
      expect(branch.referral.code).toBe('REAL-F1');

      mockTree({ user_name: 'No Code' });
      const empty = await networkService.getBranchOverview('t', 'tu-f1');
      expect(empty.referral.code).toBe('');
      expect(empty.root.code).not.toBe('LAN2025');
    });

    it('forwards request options to every nested agreement call', async () => {
      const fetchMock = mockTree({ referral_code: 'X' });
      await networkService.getBranchOverview('t', 'tu-f1', {
        headers: { Authorization: 'Bearer user-token' }
      });
      expect(fetchMock.mock.calls.length).toBeGreaterThan(1);
      for (const call of fetchMock.mock.calls) {
        const init = (call as unknown[])[1] as RequestInit | undefined;
        expect(new Headers(init?.headers).get('authorization')).toBe('Bearer user-token');
      }
    });
  });
});
