import { afterEach, describe, expect, it, mock } from 'bun:test';
import type * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { retainedDelta, sumTotals } from '@/features/cashflow-agent/use-deal-simulation';
import { branchExportColumns } from '@/features/network/export';
import { NetworkService } from '@/features/network/service';
import { mapFlow } from '@/features/network/split';
import { TreeMode } from '@/features/network/tree';
import { NetworkRole } from '@/features/network/types';
import { toCsv } from '@/lib/csv';
import { renderAsync } from '../helpers/render-async';
import { viTranslator } from '../helpers/vi-translator';

mock.module('next-intl', () => ({ useTranslations: viTranslator }));
mock.module('next-intl/server', () => ({
  getTranslations: async (namespace: string) => viTranslator(namespace)
}));

const { AgentDetailCard } = await import('@/features/network/components/agent-detail-card');
const { BranchSelectedCard } = await import('@/features/network/components/branch-selected-card');
const { BranchStats } = await import('@/features/network/components/branch-stats');
const { BranchTradersTable } = await import('@/features/network/components/branch-traders-table');
const { NetworkTree } = await import('@/features/network/components/network-tree');
const { R1DealPanel } = await import('@/features/network/components/r1-deal-panel');
const { createRateDrafts } = await import('@/features/network/components/rate-drafts');
const { R2DealPanel } = await import('@/features/network/components/r2-deal-panel');

const plain = (html: string): string =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const textOf = (element: React.ReactElement): string =>
  plain(renderToStaticMarkup(<NuqsTestingAdapter>{element}</NuqsTestingAdapter>));

const service = new NetworkService();
const origFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = origFetch;
});

function mockApi(routes: Record<string, unknown>) {
  globalThis.fetch = mock(async (url: string | URL | Request) => {
    const key = Object.keys(routes).find((path) => String(url).includes(path));
    return key
      ? Response.json(routes[key])
      : Response.json({ message: 'not found' }, { status: 404 });
  }) as unknown as typeof fetch;
}

interface Amounts {
  total: string;
  branch: string;
  agent: string;
  trader: string;
  mine: string;
  master?: string;
}
const flowDto = (amounts: Amounts) => ({ trades: 2, lots: '1.5', ...amounts });

async function loadAgent(node: Record<string, unknown>) {
  mockApi({
    '/tree/': {
      viewer: { id: 'f0' },
      downlines: [{ id: 'an', role: 'F1', user_name: 'Tran An', ...node }]
    },
    '/agreements/history/': [],
    '/agreements/r1/': { rate: '70' },
    '/agreements/r2/': { rate: '40' }
  });
  const { agents } = await service.getNetworkOverview('t', 'f0');
  return agents[0];
}

describe('what the F0 sees of a branch', () => {
  it.each([
    [
      'after a clawback',
      { total: '80', branch: '56', agent: '33.6', trader: '22.4', mine: '24', master: '24' },
      'Bạn giữ 24.00 Tổng lot — Hoa hồng để chia 80.00 Nhánh An nhận 56.00',
      33.6
    ],
    [
      // The trader sits in another branch now; the money of his old trades stays whole
      'after its trader moved away',
      { total: '100', branch: '70', agent: '42', trader: '28', mine: '30', master: '30' },
      'Bạn giữ 30.00 Tổng lot — Hoa hồng để chia 100.00 Nhánh An nhận 70.00',
      42
    ],
    [
      'with fractions of a cent',
      { total: '10', branch: '6.67', agent: '3.335', trader: '3.335', mine: '3.33' },
      'Bạn giữ 3.33 Tổng lot — Hoa hồng để chia 10.00 Nhánh An nhận 6.67',
      3.33
    ]
  ])('adds up %s', async (_case, amounts, expected, agentReceived) => {
    const agent = await loadAgent({ total_commission: '999', flow: flowDto(amounts) });
    const text = textOf(
      <AgentDetailCard
        agent={agent}
        presets={[]}
        rateDrafts={createRateDrafts()}
        onSaveR1={async () => {}}
      />
    );
    expect(text).toContain(expected);
    expect(agent.agentReceived).toBe(agentReceived);
  });

  it('keeps the older figures when the backend sends no split', async () => {
    const agent = await loadAgent({
      total_commission: '42',
      viewer_commission: '30',
      branch_rebate: '100'
    });
    expect(agent).toMatchObject({
      branchPaid: 100,
      branchReceived: 70,
      agentReceived: 42,
      youKeep: 30
    });
  });

  it('never adjusts the own amount for rounding', () => {
    const flow = mapFlow(
      flowDto({
        total: '0.015',
        branch: '0.0105',
        agent: '0.0063',
        trader: '0.0042',
        mine: '0.0045'
      }),
      'F0'
    );
    expect(flow).toMatchObject({ total: 0.02, mine: 0, branch: 0.02 });
    expect(mapFlow({ total: '1' }, NetworkRole.F1)).toBeNull();
  });
});

describe('rate form previews', () => {
  const r1Form = async (rates: { r1: number | null; draftR1: number | null }) =>
    textOf(
      <R1DealPanel
        agent={{ ...(await loadAgent({})), ...rates }}
        presets={[]}
        drafts={createRateDrafts()}
        onSave={async () => {}}
      />
    );
  const r2Form = (rate: number | null, draft = rate) =>
    textOf(
      <R2DealPanel rate={rate} draft={draft} presets={[]} traderCount={3} onSave={async () => {}} />
    );

  it('splits the rebate to share between the F0 and the branch', async () => {
    expect(await r1Form({ r1: 70, draftR1: 70 })).toContain('Bạn giữ 300 Nhánh An nhận 700');
    expect(await r1Form({ r1: 70, draftR1: 60 })).toContain(
      'Bạn giữ 300 → 400 (+100) Nhánh An nhận 700 → 600 (−100)'
    );
  });

  it('splits what the branch receives between the trader and the F1', () => {
    expect(r2Form(40)).toContain('Mỗi 100 USD nhánh nhận Trader nhận 40 Bạn giữ 60');
  });

  it('counts a missing rate as 0%: the upline keeps everything', async () => {
    expect(await r1Form({ r1: null, draftR1: null })).toContain('Bạn giữ 1,000 Nhánh An nhận 0');
    expect(r2Form(null)).toContain('Trader nhận 0 Bạn giữ 100');
  });
});

describe('what the F1 sees of his branch', () => {
  // R1 70, R2 40 on 107 USD: the F0 kept 32.10
  const TRADER_FLOW = {
    total: '107',
    branch: '74.9',
    agent: '44.94',
    trader: '29.96',
    mine: '44.94',
    master: '32.1'
  };
  const group = (kind: string, amounts: Amounts) => ({ kind, ...flowDto(amounts) });

  async function loadBranch() {
    mockApi({
      '/tree/': {
        viewer: { id: 'an', user_name: 'Tran An', total_commission: '1', total_lots: '4' },
        downlines: [
          {
            id: 'binh',
            role: 'F2',
            user_name: 'Binh',
            signed_in: false,
            flow: flowDto(TRADER_FLOW)
          }
        ]
      },
      '/agreements/history/': [{ rate: '40', effective_from: '2026-11-25T00:00:00Z' }],
      '/agreements/r2/': { rate: '40' },
      '/earnings/summary': {
        role: 'F1',
        days: 0,
        mine: { earned: '156.94', recalled: '0', net: '156.94', held: '0', released: '156.94' },
        trades: 6,
        lots: '4',
        perLot: null,
        groups: [
          group('own', { total: '100', branch: '70', agent: '70', trader: '0', mine: '70' }),
          // 74.90 of the trader still in the branch and 70 of one who left
          group('downline', {
            total: '207',
            branch: '144.9',
            agent: '86.94',
            trader: '57.96',
            mine: '86.94'
          })
        ]
      }
    });
    return service.getBranchOverview('t', 'an');
  }

  it('totals every trade that paid him, also those no trader row shows', async () => {
    const { stats, root } = await loadBranch();
    expect(stats).toMatchObject({ branchReceived: 214.9, youKeep: 156.94 });
    expect(root).toMatchObject({ branchReceived: 214.9, youKeep: 156.94 });
  });

  it('adds up per trader and never shows the share of the F0', async () => {
    const data = await loadBranch();
    expect(data.traders[0]).toMatchObject({
      branchReceived: 74.9,
      youKeep: 44.94,
      traderReceived: 29.96
    });
    const treeData = { mode: TreeMode.BRANCH, root: data.root, traders: data.traders } as const;
    const selected = textOf(<BranchSelectedCard trader={data.traders[0]} />);
    const rendered = [
      plain(await renderAsync(<BranchStats stats={data.stats} />)),
      textOf(<BranchTradersTable traders={data.traders} />),
      textOf(<NetworkTree data={treeData} selectedId='' onSelect={() => {}} />),
      selected
    ].join('\n');
    expect(rendered).toMatch(/^\s*Bạn giữ 156\.94 .*Nhánh nhận 214\.90/);
    expect(rendered).toContain('Bạn giữ 44.94 Tổng lot');
    expect(rendered).toContain('74.90 29.96 44.94');
    expect(rendered).toContain('nhánh nhận 214.90 · bạn giữ 156.94');
    expect(selected).toContain('Chưa đăng nhập');

    const screens = [
      rendered,
      toCsv(
        branchExportColumns((key) => key),
        data.traders
      ),
      JSON.stringify(data)
    ].join('\n');
    // The rebate to share from this trader, and the F0's part of it
    expect(screens).not.toMatch(/32\.1|\b107\b|F0/);
  });
});

describe('deal simulator', () => {
  it('works from the real total, not from today’s rate', () => {
    // 100 USD paid while R1 was 70; R1 is 50 now
    expect(retainedDelta(100, 50, 60)).toBe(-10);
  });

  it('counts a missing or zero rate as 0%', () => {
    expect(retainedDelta(100, null, 70)).toBe(-70);
    expect(retainedDelta(100, 0, 70)).toBe(-70);
    expect(retainedDelta(100, 0, 0)).toBe(0);
  });

  it('knows no total without a split from the backend', () => {
    expect(sumTotals(new Map())).toBeNull();
    expect(sumTotals(new Map([['a', 70]]))).toBe(70);
  });
});
