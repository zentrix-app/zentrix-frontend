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
  ROOT_ID,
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
  root: { initials: 'F0' },
  agents: [
    agent('a1', 'Đạt Nguyễn', [trader('t1', 'Alice'), trader('t2', 'Bob')]),
    agent('a2', 'Carol', [])
  ],
  unlinked: [unlinked('u1', 'Dave'), unlinked('u2', 'Erin')]
};

const OPTIONS: FlattenOptions = {
  expanded: new Set([ROOT_ID]),
  limits: {},
  pageFirst: 6,
  paging: true
};

function nodeRows(rows: TreeRow[]) {
  return rows.map((r) => r.id);
}

describe('network tree logic: predicates', () => {
  it('flags only selectable people', () => {
    expect((['agent', 'trader', 'unlinked'] as const).every(isPerson)).toBe(true);
    expect(isPerson('root')).toBe(false);
    expect(isPerson('group')).toBe(false);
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
    expect(nodes[1]?.keys).toEqual(['a1@agent.test']);
    expect(nodes[2]?.keys).toEqual(['t1@mail.test', 'ACC-t1']);
    expect(nodes[5]?.name).toBe('Unlinked');
  });

  it('has no unlinked group while everybody is in a branch', () => {
    const nodes = buildNodes({ ...NETWORK, unlinked: [] }, LABELS);
    expect(nodes.map((n) => n.kind)).not.toContain('group');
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
    const nodes = buildNodes(NETWORK, LABELS).filter((n) => n.kind === 'agent');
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

  it('shows only people in the open unlinked group', () => {
    const rows = flattenVisible(h.roots, {
      ...OPTIONS,
      expanded: new Set([ROOT_ID, UNLINKED_ID])
    });
    expect(nodeRows(rows)).toEqual(['root', 'a1', 'a2', 'unlinked', 'u1', 'u2']);
    expect(rows[4]).toMatchObject({
      depth: 2,
      posInSet: 1,
      setSize: 2,
      elbow: { last: false, dashed: true },
      rails: [{ show: false, dashed: false }]
    });
    expect(rows[5]).toMatchObject({ posInSet: 2, elbow: { last: true, dashed: true } });
  });

  it('pages children with a more row and respects limits', () => {
    const rows = flattenVisible(h.roots, {
      ...OPTIONS,
      expanded: new Set([ROOT_ID, UNLINKED_ID]),
      limits: { [UNLINKED_ID]: 1 }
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
});
