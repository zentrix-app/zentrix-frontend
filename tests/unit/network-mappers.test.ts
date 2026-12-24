import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { NetworkService } from '@/features/network/service';

const TENANT = 'tenant-1';
const F0 = 'f0-id';
const F1_A = 'f1a00000-0000-0000-0000-000000000001';
const F1_B = 'f1b00000-0000-0000-0000-000000000002';
const F2_A = 'f2a00000-0000-0000-0000-000000000003';
const F2_B = 'f2b00000-0000-0000-0000-000000000004';
const UNLINKED = 'unl00000-0000-0000-0000-000000000005';

const TREE = {
  viewer: {
    id: F0,
    user_name: 'Minh Nguyen',
    created_at: '2026-01-02T00:00:00Z',
    total_lots: '1.5',
    total_commission: '820.4'
  },
  downlines: [
    {
      id: F1_A,
      role: 'F1',
      user_name: 'Lan Tran Pham',
      user_email: 'lan@example.com',
      referral_code: 'LAN2025',
      created_at: '2026-01-15T10:00:00Z',
      linked_at: '2026-02-03T10:00:00Z',
      total_lots: '12.5',
      total_commission: 300
    },
    { id: F1_B, role: 'F1', user_id: 7, total_lots: '0', total_commission: '0' },
    {
      id: F2_A,
      role: 'F2',
      parent_tenant_user_id: F1_A,
      user_name: 'Hoa',
      user_email: 'hoa@example.com',
      account_number: 'MT5-111',
      total_lots: 4,
      total_commission: '25.5'
    },
    { id: F2_B, role: 'F2', parent_tenant_user_id: F1_A, user_id: 42 }
  ],
  unlinked: [
    { id: UNLINKED, user_name: 'Stray Trader', total_lots: '2' },
    { id: 'abcdef123456', total_lots: '1' }
  ]
};

const HISTORY = [
  {
    child_tenant_user_id: F1_A,
    rate: '65',
    effective_from: '2026-03-01T00:00:00Z',
    effective_to: '2026-04-01T00:00:00Z'
  },
  { child_tenant_user_id: F1_A, rate: '70', created_at: '2026-04-01T00:00:00Z' },
  { child_tenant_user_id: 'other', rate: '99' }
];

type Routes = Record<string, () => Response | Promise<Response>>;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('network service characterization', () => {
  const origFetch = globalThis.fetch;
  const service = new NetworkService();

  function mockRoutes(routes: Routes) {
    globalThis.fetch = mock(async (url: string | URL | Request) => {
      const key = Object.keys(routes).find((k) => url.toString().includes(k));
      return key ? routes[key]() : json({ message: 'not found' }, 404);
    }) as unknown as typeof fetch;
  }

  beforeEach(() => {
    mockRoutes({
      '/tree/': () => json(TREE),
      '/agreements/history/': () => json(HISTORY),
      [`/agreements/r1/${TENANT}/${F0}/${F1_A}`]: () => json({ rate: '75' }),
      [`/agreements/r2/${TENANT}/${F1_A}`]: () => json({ rate: '35' })
    });
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('maps the F0 tree into the network overview', async () => {
    const overview = await service.getNetworkOverview(TENANT, F0);

    expect(overview.stats).toEqual({
      members: 1 + 4 + 2,
      f1Agents: 2,
      f2Traders: 2,
      unlinked: 2,
      // Own 1.5 + F1s 12.5 and 0 (their traders included) + unlinked 3
      totalLots: 17
    });
    expect(overview.root).toEqual({ initials: 'MN', lots: 17, kept: 820.4 });
    expect(overview.r1Presets).toEqual([60, 65, 70, 75, 80]);
    expect(overview.defaultAgentId).toBe(F1_A);

    const [agentA, agentB] = overview.agents;
    expect(agentA).toMatchObject({
      id: F1_A,
      name: 'Lan Tran Pham',
      shortName: 'Pham',
      initials: 'LP',
      tone: 2,
      code: 'LAN2025',
      email: 'lan@example.com',
      joinedAt: '2026-02-03',
      lots: 12.5,
      r1: 75,
      draftR1: 75,
      branchPaid: null,
      agentReceived: 300,
      youKeep: null,
      r2: 35,
      traderCount: 2
    });
    expect(agentA.history).toEqual([
      { rate: 65, from: '2026-03-01', to: '2026-04-01' },
      { rate: 70, from: '2026-04-01', to: null }
    ]);
    expect(agentA.traders[0]).toEqual({
      id: F2_A,
      name: 'Hoa',
      initials: 'HO',
      tone: 3,
      lots: 4,
      received: 25.5,
      isNew: false,
      email: 'hoa@example.com',
      account: 'MT5-111'
    });
    expect(agentA.traders[1]).toMatchObject({
      name: 'Trader 2',
      initials: 'TR',
      tone: 4,
      email: '—',
      account: '—',
      lots: null,
      received: null
    });

    // F1 without any endpoint data: no R1 deal yet, so no invented rate or history
    expect(agentB).toMatchObject({
      name: 'Agent F1 (2)',
      shortName: '(2)',
      initials: 'A(',
      code: '—',
      email: '—',
      r1: null,
      draftR1: null,
      r2: null,
      traderCount: 0,
      joinedAt: '—',
      lots: 0,
      agentReceived: 0
    });
    expect(agentB.history).toEqual([]);

    expect(overview.unlinked[0]).toEqual({
      id: UNLINKED,
      name: 'Stray Trader',
      initials: 'ST',
      tone: 4,
      lots: 2,
      youKeep: null,
      isNew: false,
      email: '—',
      account: '—'
    });
    expect(overview.unlinked[1]).toMatchObject({
      name: 'Unlinked Trader 2',
      email: '—'
    });
  });

  it('shows no deal, not an old rate, when no R1 or R2 is active', async () => {
    mockRoutes({
      '/tree/': () => json(TREE),
      '/agreements/history/': () => json(HISTORY)
    });

    const overview = await service.getNetworkOverview(TENANT, F0);

    expect(overview.agents[0].r1).toBeNull();
    expect(overview.agents[0].r2).toBeNull();
  });

  it.each(['r1', 'r2'])('fails when the %s rate cannot be read', async (rate) => {
    mockRoutes({
      '/tree/': () => json(TREE),
      '/agreements/history/': () => json(HISTORY),
      [`/agreements/${rate}/`]: () => json({ message: 'boom' }, 500)
    });
    await expect(service.getNetworkOverview(TENANT, F0)).rejects.toThrow('boom');
  });

  it('shows the F0 figures of a branch and an unlinked trader when the API sends them', async () => {
    const [agent, ...rest] = TREE.downlines;
    mockRoutes({
      '/tree/': () =>
        json({
          ...TREE,
          downlines: [{ ...agent, branch_rebate: '500.5', viewer_commission: '0' }, ...rest],
          unlinked: [{ id: UNLINKED, viewer_commission: '12' }]
        })
    });
    const { agents, unlinked } = await service.getNetworkOverview(TENANT, F0);
    expect(agents[0]).toMatchObject({ branchPaid: 500.5, youKeep: 0 });
    expect(agents[1]).toMatchObject({ branchPaid: null, youKeep: null });
    expect(unlinked[0].youKeep).toBe(12);
  });

  it('gives no total when one part of it is unknown', async () => {
    mockRoutes({
      '/tree/': () => json({ ...TREE, unlinked: [{ id: UNLINKED }] })
    });
    const overview = await service.getNetworkOverview(TENANT, F0);
    expect(overview.stats.totalLots).toBeNull();
    expect(overview.root.lots).toBeNull();
    expect(overview.unlinked[0].lots).toBeNull();
  });

  it('tolerates a failing or malformed history endpoint', async () => {
    mockRoutes({
      '/tree/': () => json(TREE),
      '/agreements/history/': () => json({ not: 'an array' })
    });

    const overview = await service.getNetworkOverview(TENANT, F0);

    // No R1 endpoint and no history: "no deal yet" rather than a synthesized entry
    expect(overview.agents.map((agent) => [agent.r1, agent.history])).toEqual([
      [null, []],
      [null, []]
    ]);
    expect(overview.stats.f1Agents).toBe(2);
  });

  it('propagates a failing tree call instead of an empty overview', async () => {
    mockRoutes({ '/tree/': () => json({ message: 'boom' }, 500) });

    await expect(service.getNetworkOverview(TENANT, F0)).rejects.toThrow('boom');
  });

  it('maps the F1 tree into the branch overview', async () => {
    mockRoutes({
      '/tree/': () =>
        json({
          viewer: {
            id: F1_A,
            user_name: 'Lan Tran',
            referral_code: 'LAN2025',
            total_lots: '9',
            total_commission: '40'
          },
          downlines: [
            { ...TREE.downlines[2], linked_at: new Date().toISOString() },
            {
              ...TREE.downlines[3],
              linked_at: '2026-01-05T00:00:00Z',
              total_lots: '0',
              total_commission: '0'
            }
          ]
        }),
      '/analytics/overview/': () =>
        json({ topTraders: [{ id: F2_A, keepAmount: '30', traderAmount: '25.5' }] }),
      '/agreements/history/': () => json([{ rate: '45', effective_from: '2026-05-01T00:00:00Z' }]),
      '/agreements/r2/': () => json({ rate: '45' })
    });

    const branch = await service.getBranchOverview(TENANT, F1_A);

    expect(branch.stats).toEqual({
      traders: 2,
      activeTraders: 1,
      totalLots: 9,
      branchReceived: 65.5,
      youKeep: 40
    });
    expect(branch.root).toEqual({
      initials: 'LT',
      code: 'LAN2025',
      lots: 9,
      branchReceived: 65.5,
      youKeep: 40
    });
    expect(branch.r2).toBe(45);
    expect(branch.draftR2).toBe(45);
    expect(branch.r2Presets).toEqual([30, 35, 40, 45, 50]);
    expect(branch.history).toEqual([{ rate: 45, from: '2026-05-01', to: null }]);
    expect(branch.referral).toEqual({ code: 'LAN2025', linkedThisMonth: 1 });
    expect(branch.traders[0]).toEqual({
      id: F2_A,
      name: 'Hoa',
      initials: 'HO',
      tone: 3,
      lots: 4,
      branchReceived: 55.5,
      traderReceived: 25.5,
      youKeep: 30,
      hasTrades: true,
      isNew: true,
      email: 'hoa@example.com',
      account: 'MT5-111'
    });
    expect(branch.traders[1]).toMatchObject({
      name: 'Trader 2',
      email: '—',
      account: '—',
      lots: 0,
      traderReceived: 0,
      youKeep: null,
      hasTrades: false,
      isNew: false
    });
  });

  it('ignores F0-only fields on the branch page', async () => {
    const leaked = { ...TREE.downlines[2], branch_rebate: '777', viewer_commission: '888' };
    mockRoutes({ '/tree/': () => json({ viewer: { id: F1_A }, downlines: [leaked] }) });
    const text = JSON.stringify(await service.getBranchOverview(TENANT, F1_A));
    expect(text).not.toContain('777');
    expect(text).not.toContain('888');
  });

  it('keeps the branch page without the per-trader split', async () => {
    mockRoutes({
      '/tree/': () =>
        json({
          viewer: { id: F1_A, total_lots: '4', total_commission: '40' },
          downlines: [TREE.downlines[2]]
        }),
      '/analytics/overview/': () => json({ message: 'down' }, 500)
    });
    const branch = await service.getBranchOverview(TENANT, F1_A);
    expect(branch.stats.youKeep).toBe(40);
    expect(branch.traders[0]).toMatchObject({
      traderReceived: 25.5,
      youKeep: null,
      branchReceived: null
    });
  });

  it('never invents a referral code or R2 deal when endpoints are empty', async () => {
    mockRoutes({ '/tree/': () => json({ viewer: { id: F1_A }, downlines: [] }) });

    const branch = await service.getBranchOverview(TENANT, F1_A);

    expect(branch.root.initials).toBe('TL');
    expect(branch.root.code).toBe('');
    expect(branch.referral.code).toBe('');
    expect(branch.r2).toBeNull();
    expect(branch.draftR2).toBeNull();
    expect(branch.history).toEqual([]);
  });

  it('propagates a failing tree call instead of an empty branch overview', async () => {
    mockRoutes({ '/tree/': () => json({ message: 'boom' }, 500) });

    await expect(service.getBranchOverview(TENANT, F1_A)).rejects.toThrow('boom');
  });

  it('posts snake_case payloads for agreements and referral linking', async () => {
    const bodies: Record<string, unknown> = {};
    globalThis.fetch = mock(async (url: string | URL | Request, init?: RequestInit) => {
      bodies[url.toString()] = JSON.parse(String(init?.body));
      return json({ ok: true });
    }) as unknown as typeof fetch;

    await service.setR1({ tenantId: 't', f0TenantUserId: 'a', f1TenantUserId: 'b', rate: '70' });
    await service.setR2({ tenantId: 't', f1TenantUserId: 'b', rate: '40' });
    await service.linkReferral({ tenantId: 't', tenantUserId: 'u', referralCode: 'CODE' });

    const byPath = (suffix: string) =>
      Object.entries(bodies).find(([url]) => url.endsWith(suffix))?.[1];
    expect(byPath('/agreements/r1')).toEqual({
      tenant_id: 't',
      f0_tenant_user_id: 'a',
      f1_tenant_user_id: 'b',
      rate: '70'
    });
    expect(byPath('/agreements/r2')).toEqual({
      tenant_id: 't',
      f1_tenant_user_id: 'b',
      rate: '40'
    });
    expect(byPath('/tree/link')).toEqual({
      tenant_id: 't',
      tenant_user_id: 'u',
      referral_code: 'CODE'
    });
  });
});
