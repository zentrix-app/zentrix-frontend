import { afterEach, describe, expect, it, mock } from 'bun:test';
import type * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { retainedDelta, sumTotals } from '@/features/cashflow-agent/use-deal-simulation';
import { findTraders } from '@/features/network/branch-search';
import { branchExportColumns } from '@/features/network/export';
import { NetworkService } from '@/features/network/service';
import { mapFlow } from '@/features/network/split';
import { NetworkRole, type BranchTrader } from '@/features/network/types';
import { toCsv } from '@/lib/csv';
import { renderAsync } from '../helpers/render-async';
import { viTranslator } from '../helpers/vi-translator';

mock.module('next-intl', () => ({ useTranslations: viTranslator }));
mock.module('next-intl/server', () => ({
  getTranslations: async (namespace: string) => viTranslator(namespace)
}));

const { AgentDetailCard } = await import('@/features/network/components/agent-detail-card');
const { BranchRatesCard, NoR1Warning } =
  await import('@/features/network/components/branch-rates-card');
const { BranchStats } = await import('@/features/network/components/branch-stats');
const { BranchTradersTable } = await import('@/features/network/components/branch-traders-table');
const { R1DealPanel } = await import('@/features/network/components/r1-deal-panel');
const { createRateDrafts } = await import('@/features/network/components/rate-drafts');
const { R2DealPanel } = await import('@/features/network/components/r2-deal-panel');

const textOf = (element: React.ReactElement): string => plain(renderToStaticMarkup(element));
const plain = (html: string): string =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const JARGON = /\bR[12]\b|clawback|giao kèo|tuyến dưới/i;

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
      'An 80.00 USD Bạn giữ 24.00 USD An giữ 33.60 USD Trader nhận 22.40 USD'
    ],
    [
      // The trader sits in another branch now; the money of his old trades stays whole
      'after its trader moved away',
      { total: '100', branch: '70', agent: '42', trader: '28', mine: '30', master: '30' },
      'An 100.00 USD Bạn giữ 30.00 USD An giữ 42.00 USD Trader nhận 28.00 USD'
    ],
    [
      'with fractions of a cent',
      { total: '10', branch: '6.67', agent: '3.335', trader: '3.335', mine: '3.33' },
      'An 10.00 USD Bạn giữ 3.33 USD An giữ 3.33 USD Trader nhận 3.34 USD'
    ]
  ])('adds up %s', async (_case, amounts, expected) => {
    const agent = await loadAgent({ total_commission: '999', flow: flowDto(amounts) });
    const text = textOf(
      <AgentDetailCard
        agent={agent}
        presets={[]}
        rateDrafts={createRateDrafts()}
        onSaveR1={async () => {}}
      />
    );
    expect(text).toContain(`Sàn trả cho nhánh ${expected}`);
    expect(text).toContain('An chia cho trader 40% phần của nhánh');
    expect(text).not.toMatch(JARGON);
  });

  it('keeps the older figures when the backend sends no split', async () => {
    const agent = await loadAgent({
      total_commission: '42',
      viewer_commission: '30',
      branch_rebate: '100'
    });
    expect(agent).toMatchObject({ flow: null, branchPaid: 100, agentReceived: 42, youKeep: 30 });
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

const HISTORY = [
  { rate: 40, from: '2026-11-25', to: null },
  { rate: 35, from: '2026-09-01', to: '2026-11-24' }
];
const ratesCard = (receivedRate: number | null | undefined, history = HISTORY) =>
  textOf(
    <BranchRatesCard
      receivedRate={receivedRate}
      rate={40}
      draft={40}
      presets={[]}
      history={history}
      onSave={async () => {}}
    />
  );

describe('earlier rates', () => {
  it('are listed only when there are any', () => {
    expect(ratesCard(70)).toContain('35% phần của nhánh');
    expect(ratesCard(70, HISTORY.slice(0, 1))).not.toContain('Lịch sử');
  });
});

describe('search in the list of traders', () => {
  it('ignores a query in the URL while the list is too short for a search box', () => {
    const traders = Array.from({ length: 8 }, (_, i) => ({
      name: `T${i}`,
      email: '—',
      account: `51${i}`
    })) as BranchTrader[];
    expect(findTraders(traders.slice(0, 7), '513')).toHaveLength(7);
    expect(findTraders(traders, '513')).toHaveLength(1);
  });
});

describe('rate form previews per 100 USD the broker pays', () => {
  const agentWith = async (rates: { r1: number | null; r2: number | null; draftR1?: number }) => ({
    ...(await loadAgent({})),
    ...rates,
    draftR1: rates.draftR1 ?? rates.r1
  });
  const r1Form = async (rates: Parameters<typeof agentWith>[0]) =>
    textOf(
      <R1DealPanel
        agent={await agentWith(rates)}
        presets={[]}
        drafts={createRateDrafts()}
        onSave={async () => {}}
      />
    );
  const r2Form = (receivedRate: number | null | undefined, rate: number | null = 40) =>
    textOf(
      <R2DealPanel
        rate={rate}
        draft={rate}
        receivedRate={receivedRate}
        presets={[]}
        onSave={async () => {}}
      />
    );

  it('shows 30 / 42 / 28 to the F0', async () => {
    const text = await r1Form({ r1: 70, r2: 40 });
    expect(text).toContain('Mỗi 100 USD sàn trả Bạn giữ 30 An giữ 42 Trader nhận 28');
  });

  it('offers to undo only a changed rate', async () => {
    expect(await r1Form({ r1: 70, r2: 40 })).not.toContain('Huỷ');
    expect(await r1Form({ r1: 70, r2: 40, draftR1: 60 })).toContain('Huỷ');
  });

  it('tells the F0 that a lower R1 takes money from the traders', async () => {
    const text = await r1Form({ r1: 70, r2: 40, draftR1: 60 });
    expect(text).toContain('Bạn giữ 30 → 40 (+10) An giữ 42 → 36 (−6) Trader nhận 28 → 24 (−4)');
    expect(text).toContain('từ 28 xuống 24 USD');
    expect(await r1Form({ r1: 70, r2: 40, draftR1: 80 })).not.toContain('cũng nhận ít hơn');
  });

  it('says that traders get 0 while the F1 has no R2', async () => {
    const text = await r1Form({ r1: 70, r2: null });
    expect(text).toContain('Trader nhận 0');
    expect(text).toContain('An chưa đặt mức chia cho trader nên trader đang nhận 0');
  });

  it('names one missing rate at a time to the F0', async () => {
    const text = await r1Form({ r1: null, r2: null });
    expect(text).toContain('Bạn chưa đặt mức chia nên An và trader đang nhận 0');
    expect(text).not.toContain('An chưa đặt mức chia');
  });

  it('shows 42 / 28 to the F1', () => {
    const text = r2Form(70);
    expect(text).toContain('Mỗi 100 USD sàn trả Bạn giữ 42 Cho trader 28');
    expect(text).not.toContain('Bạn chưa đặt mức chia');
  });

  it('warns an F1 who has not set a rate for his traders', () => {
    expect(r2Form(70, null)).toContain('Bạn chưa đặt mức chia nên trader đang nhận 0');
  });

  it.each([null, 0])('warns an F1 whose R1 is %p instead of previewing money', (rate) => {
    expect(r2Form(rate)).not.toContain('Mỗi 100 USD');
    expect(textOf(<NoR1Warning receivedRate={rate} />)).toContain('bạn và trader đều nhận 0');
  });

  it('does not claim a missing R1 when the backend does not tell', () => {
    expect(r2Form(undefined)).toContain('Mỗi 100 USD nhánh nhận');
    expect(ratesCard(undefined)).not.toContain('Nhánh nhận từ sàn');
    expect(textOf(<NoR1Warning receivedRate={undefined} />)).toBe('');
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
        downlines: [{ id: 'binh', role: 'F2', user_name: 'Binh', flow: flowDto(TRADER_FLOW) }]
      },
      '/agreements/history/': [{ rate: '40', effective_from: '2026-11-25T00:00:00Z' }],
      '/agreements/r2/': { rate: '40' },
      '/agreements/mine': {
        role: 'F1',
        received: { rate: '70', of: 'total' },
        given: { rate: '40', of: 'branch' },
        earns: true
      },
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

  it('explains the part of the total that no trader row shows', async () => {
    const { stats } = await loadBranch();
    expect(stats).toMatchObject({ branchReceived: 214.9, youKeep: 156.94, own: 70, former: 70 });
  });

  it('adds up per trader and never shows the share of the F0', async () => {
    const data = await loadBranch();
    expect(data.traders[0]).toMatchObject({
      branchReceived: 74.9,
      youKeep: 44.94,
      traderReceived: 29.96
    });
    const rendered = [
      plain(await renderAsync(<BranchStats stats={data.stats} />)),
      textOf(<BranchTradersTable traders={data.traders} query='' />),
      ratesCard(data.receivedRate)
    ].join('\n');
    expect(rendered).toContain('29.96 44.94');
    expect(rendered).toContain('Nhánh nhận từ sàn 70% số sàn trả');
    expect(rendered).not.toMatch(JARGON);

    const screens = [
      rendered,
      toCsv(
        branchExportColumns((key) => key),
        data.traders
      ),
      JSON.stringify(data)
    ].join('\n');
    // 32.1 of this flow, 30 per 100 in the preview
    expect(screens).not.toMatch(/32\.1|F0 (giữ|nhận)|\b30 →/);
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
