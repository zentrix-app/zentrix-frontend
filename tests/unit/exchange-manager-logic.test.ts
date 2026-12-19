import { describe, expect, it } from 'bun:test';
import {
  attachParents,
  buildHierarchy,
  collectSubtreeIds,
  filterHierarchy,
  getDefaultExpandedIds,
  selectMembers
} from '@/features/exchange-manager/affiliate-tree';
import { toTier } from '@/features/exchange-manager/tier';
import { createSimulatedTransaction } from '@/features/exchange-manager/transaction-simulation';
import {
  buildDailyChart,
  filterByNode,
  filterBySearch
} from '@/features/exchange-manager/transaction-mappers';
import { Tier, type Transaction, type TreeNode } from '@/features/exchange-manager/types';

const node = (
  id: string,
  type: Tier,
  parentId?: string,
  extra: Partial<TreeNode> = {}
): TreeNode => ({
  id,
  type,
  label: id,
  volume: 0,
  parentId,
  ...extra
});

const NODES: TreeNode[] = [
  node('F0', Tier.F0),
  node('F1-X', Tier.F1, 'F0', { email: 'x@zentrix.io' }),
  node('F2-A', Tier.F2, 'F1-X', { walletAddress: '0xABC' }),
  node('F2-B', Tier.F2, 'F1-X'),
  node('F1-Y', Tier.F1, 'F0')
];

const tx = (
  id: string,
  userId: string,
  userLabel: string,
  createdAt = '2026-01-01'
): Transaction => ({
  id,
  userId,
  userLabel,
  volume: 100,
  rebate: 1,
  createdAt,
  quarter: 'Q1',
  month: 'Jan',
  year: 2026
});

describe('toTier', () => {
  it('resolves known values and falls back for missing or unknown ones', () => {
    expect(toTier('F1')).toBe(Tier.F1);
    expect(toTier(undefined)).toBe(Tier.F0);
    expect(toTier(null, Tier.F2)).toBe(Tier.F2);
    expect(toTier('F9', Tier.F1)).toBe(Tier.F1);
  });
});

describe('affiliate tree helpers', () => {
  it('fills missing parents from edges without overriding existing ones', () => {
    const result = attachParents(
      [node('a', Tier.F1), node('b', Tier.F2, 'x')],
      [
        { source: 'root', target: 'a' },
        { source: 'other', target: 'b' }
      ]
    );

    expect(result.map((n) => n.parentId)).toEqual(['root', 'x']);
  });

  it('expands roots and agents by default but not traders', () => {
    expect([...getDefaultExpandedIds(NODES)].toSorted()).toEqual(['F0', 'F1-X', 'F1-Y']);
  });

  it('builds the hierarchy with descendant and tier counts', () => {
    const { rootNodes, totalCount, tierCounts } = buildHierarchy(NODES);

    expect(totalCount).toBe(5);
    expect(tierCounts).toEqual({ F0: 1, F1: 2, F2: 2 });
    expect(rootNodes).toHaveLength(1);
    expect(rootNodes[0].totalDescendants).toBe(4);
    expect(rootNodes[0].children.map((c) => [c.id, c.totalDescendants])).toEqual([
      ['F1-X', 2],
      ['F1-Y', 0]
    ]);
  });

  it('treats nodes with unknown parents as roots', () => {
    const { rootNodes } = buildHierarchy([node('orphan', Tier.F2, 'missing')]);
    expect(rootNodes.map((n) => n.id)).toEqual(['orphan']);
  });

  it('keeps matches plus their ancestor chain when filtering', () => {
    const { rootNodes } = buildHierarchy(NODES);

    const byWallet = filterHierarchy(rootNodes, ' 0xabc ');
    expect(byWallet.isFiltering).toBe(true);
    expect(byWallet.filteredRoots[0].children.map((c) => c.id)).toEqual(['F1-X']);
    expect(byWallet.filteredRoots[0].children[0].children.map((c) => c.id)).toEqual(['F2-A']);
    expect([...byWallet.matchedNodeIds].toSorted()).toEqual(['F0', 'F1-X', 'F2-A']);

    expect(filterHierarchy(rootNodes, 'nothing-matches').filteredRoots).toEqual([]);
    expect(filterHierarchy(rootNodes, '   ')).toEqual({
      filteredRoots: rootNodes,
      matchedNodeIds: new Set(),
      isFiltering: false
    });
  });

  it('selects members per active node', () => {
    expect(selectMembers(NODES, 'F0')).toEqual({
      descendants: NODES.slice(1),
      counts: { f1: 2, f2: 2 }
    });
    const agent = selectMembers(NODES, 'F1-X');
    expect(agent.descendants.map((n) => n.id)).toEqual(['F2-A', 'F2-B']);
    expect(agent.counts).toEqual({ f1: 0, f2: 2 });
    expect(selectMembers(NODES, 'F2').descendants).toEqual([]);
    expect(selectMembers(undefined, 'F0').counts).toEqual({ f1: 0, f2: 0 });
  });

  it('collects subtree node ids from a root node', () => {
    expect([...collectSubtreeIds(NODES, 'F1-X')].toSorted()).toEqual(['F1-X', 'F2-A', 'F2-B']);
    expect([...collectSubtreeIds(NODES, 'F2-A')]).toEqual(['F2-A']);
  });
});

describe('transaction helpers', () => {
  const list = [
    tx('TX-1', '882190', 'Trader (882190)'),
    tx('TX-2', 'MT5', 'Trader F2', '2026-01-02')
  ];

  it('filters by node id or label, and by trimmed case-insensitive search', () => {
    expect(filterByNode(list, undefined)).toBe(list);
    expect(filterByNode(list, '882190').map((t) => t.id)).toEqual(['TX-1']);
    expect(filterByNode(list, 'f2').map((t) => t.id)).toEqual(['TX-2']);
    const withTenantUser = [
      { ...tx('TX-10', '882190', 'Trader'), tenantUserId: 'f2-uuid-1' },
      { ...tx('TX-11', '882191', 'Trader'), tenantUserId: 'f2-uuid-2' }
    ];
    expect(
      filterByNode(withTenantUser, 'f1-uuid', new Set(['f1-uuid', 'f2-uuid-1'])).map((t) => t.id)
    ).toEqual(['TX-10']);
    expect(filterBySearch(list, '  tx-2 ').map((t) => t.id)).toEqual(['TX-2']);
    expect(filterBySearch(list, '   ')).toBe(list);
  });

  it('aggregates the daily chart in first-seen order', () => {
    expect(buildDailyChart([...list, tx('TX-3', 'a', 'b')])).toEqual([
      { name: '2026-01-01', volume: 200, profit: 2 },
      { name: '2026-01-02', volume: 100, profit: 1 }
    ]);
  });

  it('creates deterministic simulated live transactions', () => {
    const live = createSimulatedTransaction('F2-A', () => 0, new Date('2026-05-01T08:09:10Z'));

    expect(live).toMatchObject({
      id: 'TX-LIVE-1000',
      userId: 'F2-A',
      userLabel: 'Demo Trader A (SIM-1001)',
      volume: 0.01,
      rebate: 0.08,
      quarter: 'Q2',
      month: 'May',
      year: 2026
    });
    expect(createSimulatedTransaction(undefined, () => 0).userId).toBe('F2-LIVE');
  });
});
