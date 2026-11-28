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
  viewer: { id: F0, user_name: 'Minh Nguyen', created_at: '2026-01-02T00:00:00Z' },
  downlines: [
    {
      id: F1_A,
      role: 'F1',
      user_name: 'Lan Tran Pham',
      user_email: 'lan@example.com',
      referral_code: 'LAN2025',
      created_at: '2026-02-03T10:00:00Z',
      total_lots: '12.5',
      total_commission: 300
    },
    { id: F1_B, role: 'F1', user_id: 7 },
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
  unlinked: [{ id: UNLINKED, user_name: 'Stray Trader' }, { id: 'abcdef123456' }]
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
      monthLots: 0
    });
    expect(overview.root).toEqual({ initials: 'MN', lots: 0, kept: 0 });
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
      branchPaid: 300,
      agentReceived: 300,
      youKeep: 0,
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
      tradeId: 'tr-f2a000',
      email: 'hoa@example.com',
      account: 'MT5-111'
    });
    expect(agentA.traders[1]).toMatchObject({
      name: 'Trader 2',
      initials: 'TR',
      tone: 4,
      email: 'f2b00000@trader.local',
      account: 'MT5-42',
      lots: 0,
      received: 0
    });

    // F1 without any endpoint data: defaults and synthesized history/identity
    expect(agentB).toMatchObject({
      name: 'Agent F1 (2)',
      shortName: '(2)',
      initials: 'A(',
      code: 'REF-F1B000',
      email: 'f1b00000@agent.local',
      r1: 70,
      r2: 40,
      traderCount: 0,
      lots: 0
    });
    expect(agentB.history).toHaveLength(1);
    expect(agentB.history[0]).toMatchObject({ rate: 70, to: null });

    expect(overview.unlinked[0]).toEqual({
      id: UNLINKED,
      name: 'Stray Trader',
      initials: 'ST',
      tone: 4,
      lots: 0,
      youKeep: 0,
      isNew: false,
      email: 'unlinked-unl000@zentrix.local',
      account: 'MT5-9999'
    });
    expect(overview.unlinked[1]).toMatchObject({
      name: 'Unlinked Trader 2',
      email: 'unlinked-abcdef@zentrix.local'
    });
  });

  it('falls back to history rate for R1 when the R1 endpoint fails', async () => {
    mockRoutes({
      '/tree/': () => json(TREE),
      '/agreements/history/': () => json(HISTORY)
    });

    const overview = await service.getNetworkOverview(TENANT, F0);

    expect(overview.agents[0].r1).toBe(65);
    expect(overview.agents[0].r2).toBe(40);
  });

  it('tolerates a failing or malformed history endpoint', async () => {
    mockRoutes({
      '/tree/': () => json(TREE),
      '/agreements/history/': () => json({ not: 'an array' })
    });

    const overview = await service.getNetworkOverview(TENANT, F0);

    expect(overview.agents[1].history).toHaveLength(1);
    expect(overview.stats.f1Agents).toBe(2);
  });

  it('returns the empty overview when the tree call fails', async () => {
    mockRoutes({ '/tree/': () => json({ message: 'boom' }, 500) });

    const overview = await service.getNetworkOverview(TENANT, F0);

    expect(overview).toEqual({
      stats: { members: 1, f1Agents: 0, f2Traders: 0, unlinked: 0, monthLots: 0 },
      root: { initials: 'MN', lots: 0, kept: 0 },
      agents: [],
      unlinked: [],
      r1Presets: [60, 65, 70, 75, 80],
      defaultAgentId: ''
    });
  });

  it('maps the F1 tree into the branch overview', async () => {
    mockRoutes({
      '/tree/': () =>
        json({
          viewer: { id: F1_A, user_name: 'Lan Tran', referral_code: 'LAN2025' },
          downlines: [TREE.downlines[2], TREE.downlines[3]]
        }),
      '/agreements/history/': () => json([{ rate: '45', effective_from: '2026-05-01T00:00:00Z' }]),
      '/agreements/r2/': () => json({ rate: '45' })
    });

    const branch = await service.getBranchOverview(TENANT, F1_A);

    expect(branch.stats).toEqual({
      traders: 2,
      activeTraders: 2,
      monthLots: 0,
      branchReceived: 0,
      youKeep: 0
    });
    expect(branch.root).toEqual({
      initials: 'LT',
      code: 'LAN2025',
      lots: 0,
      branchReceived: 0,
      youKeep: 0
    });
    expect(branch.r2).toBe(45);
    expect(branch.draftR2).toBe(45);
    expect(branch.r2Presets).toEqual([30, 35, 40, 45, 50]);
    expect(branch.history).toEqual([{ rate: 45, from: '2026-05-01', to: null }]);
    expect(branch.referral).toEqual({ code: 'LAN2025', linkedThisMonth: 2 });
    expect(branch.traders[0]).toEqual({
      id: F2_A,
      name: 'Hoa',
      initials: 'HO',
      tone: 3,
      lots: 0,
      branchReceived: 0,
      traderReceived: 0,
      youKeep: 0,
      hasTrades: false,
      isNew: false,
      tradeId: null,
      email: 'hoa@example.com',
      account: 'MT5-111'
    });
    expect(branch.traders[1]).toMatchObject({
      name: 'Trader 2',
      email: 'trader-f2b000@zentrix.local',
      account: 'MT5-42'
    });
  });

  it('uses defaults for branch referral code and R2 when endpoints are empty', async () => {
    mockRoutes({ '/tree/': () => json({ viewer: { id: F1_A }, downlines: [] }) });

    const branch = await service.getBranchOverview(TENANT, F1_A);

    expect(branch.root.initials).toBe('TL');
    expect(branch.root.code).toBe('LAN2025');
    expect(branch.r2).toBe(40);
    expect(branch.history).toHaveLength(1);
    expect(branch.history[0]).toMatchObject({ rate: 40, to: null });
  });

  it('returns the empty branch overview when the tree call fails', async () => {
    mockRoutes({ '/tree/': () => json({ message: 'boom' }, 500) });

    const branch = await service.getBranchOverview(TENANT, F1_A);

    expect(branch.root).toEqual({
      initials: 'TL',
      code: '',
      lots: 0,
      branchReceived: 0,
      youKeep: 0
    });
    expect(branch.r2).toBe(40);
    expect(branch.draftR2).toBe(40);
    expect(branch.history).toEqual([]);
    expect(branch.referral).toEqual({ code: '', linkedThisMonth: 0 });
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
