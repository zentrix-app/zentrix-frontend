import { describe, expect, it } from 'bun:test';
import { buildHierarchyIndex, pruneHierarchy } from '@/lib/tree/hierarchy';

interface Item {
  id: string;
  parent?: string | null;
  name: string;
}

const ITEMS: Item[] = [
  { id: 'a', name: 'alpha' },
  { id: 'b', parent: 'a', name: 'beta' },
  { id: 'c', parent: 'b', name: 'gamma' },
  { id: 'd', parent: 'a', name: 'delta' },
  { id: 'x', parent: 'ghost', name: 'orphan' }
];

const ACCESSORS = { getId: (i: Item) => i.id, getParentId: (i: Item) => i.parent };

describe('buildHierarchyIndex', () => {
  const { roots, byId } = buildHierarchyIndex(ITEMS, ACCESSORS);

  it('links children in input order and treats unknown parents as roots', () => {
    expect(roots.map((r) => r.id)).toEqual(['a', 'x']);
    expect(byId.get('a')?.children.map((c) => c.id)).toEqual(['b', 'd']);
    expect(byId.size).toBe(ITEMS.length);
  });

  it('counts all descendants recursively', () => {
    expect(byId.get('a')?.totalDescendants).toBe(3);
    expect(byId.get('b')?.totalDescendants).toBe(1);
    expect(byId.get('c')?.totalDescendants).toBe(0);
  });

  it('does not mutate the input items', () => {
    expect(ITEMS[0]).toEqual({ id: 'a', name: 'alpha' });
  });

  it('returns empty results for empty input', () => {
    const empty = buildHierarchyIndex<Item>([], ACCESSORS);
    expect(empty.roots).toEqual([]);
    expect(empty.byId.size).toBe(0);
  });
});

describe('pruneHierarchy', () => {
  const { roots } = buildHierarchyIndex(ITEMS, ACCESSORS);

  it('keeps matches with their ancestor chain and reports both id sets', () => {
    const result = pruneHierarchy<Item>(roots, (n) => n.name === 'gamma');
    expect(result.roots.map((r) => r.id)).toEqual(['a']);
    expect(result.roots[0]?.children.map((c) => c.id)).toEqual(['b']);
    expect([...result.matchedIds]).toEqual(['c']);
    expect([...result.ancestorIds].toSorted()).toEqual(['a', 'b']);
  });

  it('keeps descendants of a match only if they match themselves', () => {
    const result = pruneHierarchy<Item>(roots, (n) => n.id === 'a');
    expect(result.roots[0]?.children).toEqual([]);
  });

  it('returns nothing when no node matches and does not mutate the source', () => {
    expect(pruneHierarchy<Item>(roots, () => false).roots).toEqual([]);
    expect(roots[0]?.children).toHaveLength(2);
  });
});
