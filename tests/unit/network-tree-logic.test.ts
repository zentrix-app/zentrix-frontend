import { describe, expect, it } from 'bun:test';
import {
  buildHierarchy,
  buildNodes,
  expandableIds,
  filterHierarchy,
  flattenVisible,
  foldForSearch,
  isPerson,
  matchRange,
  nodeMatches,
  normalizeQuery,
  PAGE_FIRST,
  PAGE_STEP,
  ROOT_ID,
  TreeMode,
  TreeTier,
  UNLINKED_ID,
  type FlattenOptions,
  type TreeData,
  type TreeRow
} from '@/features/network/tree';
import type { F1Agent, NetworkTrader, UnlinkedTrader } from '@/features/network/types';

const LABELS = { rootName: 'You', groupName: 'Unlinked' };

function trader(id: string, name: string): NetworkTrader {
  return {
    id,
    name,
    initials: 'XX',
    tone: 'a',
    lots: 1,
    received: 1,
    isNew: false,
    tradeId: `t-${id}`,
    email: `${id}@mail.test`,
    account: `ACC-${id}`
  } as unknown as NetworkTrader;
}

function agent(id: string, name: string, traders: NetworkTrader[]): F1Agent {
  return {
    id,
    name,
    initials: 'AA',
    code: `CODE-${id}`,
    email: `${id}@agent.test`,
    traders
  } as unknown as F1Agent;
}

function unlinked(id: string, name: string): UnlinkedTrader {
  return {
    id,
    name,
    email: `${id}@u.test`,
    account: `U-${id}`,
    lots: 2
  } as unknown as UnlinkedTrader;
}

const NETWORK: TreeData = {
  mode: 'network',
  root: { initials: 'F0', lots: 1, kept: 1 },
  agents: [
    agent('a1', 'Đạt Nguyễn', [trader('t1', 'Alice'), trader('t2', 'Bob')]),
    agent('a2', 'Carol', [])
  ],
  unlinked: [unlinked('u1', 'Dave'), unlinked('u2', 'Erin')]
};

const BRANCH: TreeData = {
  mode: 'branch',
  root: { initials: 'F1', code: 'C', lots: 1, branchReceived: 1, youKeep: 1 },
  traders: [
    { id: 'b1', name: 'Frank', email: 'f@b.test', account: 'B-1' },
    { id: 'b2', name: 'Gina', email: 'g@b.test', account: 'B-2' }
  ] as unknown as never[]
} as TreeData;

const OPTIONS: FlattenOptions = {
  expanded: new Set([ROOT_ID]),
  limits: {},
  pageFirst: 6,
  paging: true,
  canRemind: true
};

function nodeRows(rows: TreeRow[]) {
  return rows.map((r) => r.id);
}

describe('network tree logic: constants and predicates', () => {
  it('exposes mode paging defaults and enums', () => {
    expect(PAGE_FIRST).toEqual({ network: 6, branch: 10 });
    expect(PAGE_STEP).toBe(10);
    expect(String(TreeMode.NETWORK)).toBe('network');
    expect(String(TreeTier.F2)).toBe('F2');
    expect(UNLINKED_ID).toBe('unlinked');
  });

  it('flags only selectable people', () => {
    expect(['agent', 'trader', 'unlinked', 'branchTrader'].every((k) => isPerson(k as never))).toBe(
      true
    );
    expect(isPerson('root')).toBe(false);
    expect(isPerson('group')).toBe(false);
    expect(isPerson('branchRoot')).toBe(false);
  });
});

describe('network tree logic: build', () => {
  it('builds network nodes in parent order with tiers and keys', () => {
    const nodes = buildNodes(NETWORK, LABELS);
    expect(nodes.map((n) => [n.id, n.parentId, n.tier, n.kind])).toEqual([
      ['root', null, 'F0', 'root'],
      ['a1', 'root', 'F1', 'agent'],
      ['t1', 'a1', 'F2', 'trader'],
      ['t2', 'a1', 'F2', 'trader'],
      ['a2', 'root', 'F1', 'agent'],
      ['unlinked', 'root', null, 'group'],
      ['u1', 'unlinked', null, 'unlinked'],
      ['u2', 'unlinked', null, 'unlinked']
    ]);
    expect(nodes[0]?.name).toBe('You');
    expect(nodes[1]?.keys).toEqual(['CODE-a1', 'a1@agent.test']);
    expect(nodes[2]?.keys).toEqual(['t1@mail.test', 'ACC-t1']);
    expect(nodes[5]?.name).toBe('Unlinked');
  });

  it('builds branch nodes with the F1 at the root', () => {
    const nodes = buildNodes(BRANCH, LABELS);
    expect(nodes.map((n) => [n.id, n.parentId, n.tier, n.kind])).toEqual([
      ['root', null, 'F1', 'branchRoot'],
      ['b1', 'root', 'F2', 'branchTrader'],
      ['b2', 'root', 'F2', 'branchTrader']
    ]);
    expect(nodes[1]?.keys).toEqual(['f@b.test', 'B-1']);
  });

  it('builds a hierarchy with descendant counts and total', () => {
    const h = buildHierarchy(buildNodes(NETWORK, LABELS));
    expect(h.total).toBe(8);
    expect(h.roots.map((r) => r.id)).toEqual(['root']);
    expect(h.byId.get('root')?.totalDescendants).toBe(7);
    expect(h.byId.get('a1')?.totalDescendants).toBe(2);
    expect(h.byId.get('unlinked')?.children.map((c) => c.id)).toEqual(['u1', 'u2']);
  });

  it('treats nodes with a missing parent as roots', () => {
    const nodes = buildNodes(BRANCH, LABELS).slice(1);
    const h = buildHierarchy(nodes.map((n) => ({ ...n, parentId: 'ghost' })));
    expect(h.roots).toHaveLength(2);
  });
});

describe('network tree logic: search and filter', () => {
  it('folds diacritics and đ while keeping length', () => {
    expect(foldForSearch('Đạt Nguyễn')).toBe('dat nguyen');
    expect(normalizeQuery('  ĐẠT ')).toBe('dat');
  });

  it('matches ranges only for non-empty needles', () => {
    expect(matchRange('Nguyễn', 'guy')).toEqual([1, 4]);
    expect(matchRange('abc', 'z')).toBeNull();
    expect(matchRange('abc', '')).toBeNull();
  });

  it('matches by name, key or tier', () => {
    const nodes = buildNodes(NETWORK, LABELS);
    const byId = new Map(nodes.map((n) => [n.id, n]));
    expect(nodeMatches(byId.get('t1')!, 'alice')).toBe(true);
    expect(nodeMatches(byId.get('t1')!, 'acc-t1')).toBe(true);
    expect(nodeMatches(byId.get('t1')!, 'f2')).toBe(true);
    expect(nodeMatches(byId.get('u1')!, 'f2')).toBe(false);
  });

  it('prunes to matches plus ancestors', () => {
    const h = buildHierarchy(buildNodes(NETWORK, LABELS));
    const result = filterHierarchy(h.roots, 'alice');
    expect([...result.matchedIds]).toEqual(['t1']);
    expect([...result.ancestorIds].toSorted()).toEqual(['a1', 'root']);
    const root = result.roots[0];
    expect(root?.children.map((c) => c.id)).toEqual(['a1']);
    expect(root?.children[0]?.children.map((c) => c.id)).toEqual(['t1']);
  });

  it('returns no roots when nothing matches', () => {
    const h = buildHierarchy(buildNodes(NETWORK, LABELS));
    expect(filterHierarchy(h.roots, 'zzz').roots).toEqual([]);
  });
});

describe('network tree logic: flatten and expand', () => {
  const h = buildHierarchy(buildNodes(NETWORK, LABELS));

  it('lists expandable ids depth-first', () => {
    expect(expandableIds(h.roots)).toEqual(['root', 'a1', 'unlinked']);
  });

  it('shows only the collapsed root first', () => {
    const rows = flattenVisible(h.roots, { ...OPTIONS, expanded: new Set() });
    expect(nodeRows(rows)).toEqual(['root']);
    const first = rows[0];
    expect(first?.type === 'node' && first.stem).toBeNull();
  });

  it('shows root children and a remind row when the group is open', () => {
    const rows = flattenVisible(h.roots, {
      ...OPTIONS,
      expanded: new Set([ROOT_ID, UNLINKED_ID])
    });
    expect(nodeRows(rows)).toEqual([
      'root',
      'a1',
      'a2',
      'unlinked',
      'u1',
      'u2',
      'unlinked::remind'
    ]);
    const remind = rows[6];
    expect(remind).toMatchObject({
      type: 'remind',
      count: 2,
      depth: 2,
      posInSet: 3,
      setSize: 3,
      elbow: { last: true, dashed: true }
    });
    const u1 = rows[4];
    expect(u1).toMatchObject({
      depth: 2,
      posInSet: 1,
      elbow: { last: false, dashed: true },
      rails: [{ show: false, dashed: false }]
    });
  });

  it('omits the remind row when disabled', () => {
    const rows = flattenVisible(h.roots, {
      ...OPTIONS,
      expanded: new Set([ROOT_ID, UNLINKED_ID]),
      canRemind: false
    });
    expect(nodeRows(rows)).toEqual(['root', 'a1', 'a2', 'unlinked', 'u1', 'u2']);
  });

  it('pages children with a more row and respects limits', () => {
    const rows = flattenVisible(h.roots, {
      ...OPTIONS,
      expanded: new Set([ROOT_ID, UNLINKED_ID]),
      limits: { [UNLINKED_ID]: 1 },
      canRemind: false
    });
    expect(nodeRows(rows)).toEqual(['root', 'a1', 'a2', 'unlinked', 'u1', 'unlinked::more']);
    expect(rows[5]).toMatchObject({
      type: 'more',
      shown: 1,
      total: 2,
      next: 1,
      posInSet: 2,
      setSize: 2,
      elbow: { last: true, dashed: true }
    });
  });

  it('does not page while searching and marks expanded stems', () => {
    const rows = flattenVisible(h.roots, {
      ...OPTIONS,
      expanded: new Set([ROOT_ID, 'a1']),
      pageFirst: 1,
      paging: false
    });
    expect(nodeRows(rows)).toEqual(['root', 'a1', 't1', 't2', 'a2', 'unlinked']);
    expect(rows[0]).toMatchObject({
      expandable: true,
      expanded: true,
      stem: { show: true, dashed: false }
    });
    expect(rows[2]).toMatchObject({ depth: 2, rails: [{ show: true, dashed: false }] });
  });

  it('pages branch root children by pageFirst', () => {
    const bh = buildHierarchy(buildNodes(BRANCH, LABELS));
    const rows = flattenVisible(bh.roots, { ...OPTIONS, pageFirst: 1, canRemind: false });
    expect(nodeRows(rows)).toEqual(['root', 'b1', 'root::more']);
  });
});
