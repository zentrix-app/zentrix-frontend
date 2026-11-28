export interface TreeLinks<N> {
  children: N[];
  totalDescendants: number;
}

export type LinkedNode<T> = T & TreeLinks<LinkedNode<T>>;

export interface HierarchyIndex<T> {
  roots: LinkedNode<T>[];
  byId: Map<string, LinkedNode<T>>;
}

export interface PruneResult<T> {
  roots: LinkedNode<T>[];
  matchedIds: Set<string>;
  ancestorIds: Set<string>;
}

interface NodeAccessors<T> {
  getId: (item: T) => string;
  getParentId: (item: T) => string | null | undefined;
}

function countDescendants<N extends TreeLinks<N>>(node: N): number {
  let count = 0;
  for (const child of node.children) count += 1 + countDescendants(child);
  node.totalDescendants = count;
  return count;
}

/** Links a flat parent-pointer list into a forest. Items with a missing parent become roots. */
export function buildHierarchyIndex<T>(
  items: readonly T[],
  { getId, getParentId }: NodeAccessors<T>
): HierarchyIndex<T> {
  const byId = new Map<string, LinkedNode<T>>();
  for (const item of items) byId.set(getId(item), { ...item, children: [], totalDescendants: 0 });

  const roots: LinkedNode<T>[] = [];
  for (const item of items) {
    const self = byId.get(getId(item));
    if (!self) continue;
    const parentId = getParentId(item);
    const parent = parentId ? byId.get(parentId) : undefined;
    if (parent) parent.children.push(self);
    else roots.push(self);
  }

  roots.forEach(countDescendants);
  return { roots, byId };
}

/** Keeps matching nodes plus the ancestor chain of each match. */
export function pruneHierarchy<T extends { id: string }>(
  roots: LinkedNode<T>[],
  matches: (node: LinkedNode<T>) => boolean
): PruneResult<T> {
  const matchedIds = new Set<string>();
  const ancestorIds = new Set<string>();

  function visit(node: LinkedNode<T>, ancestors: string[]): LinkedNode<T> | null {
    const isSelfMatch = matches(node);
    if (isSelfMatch) {
      matchedIds.add(node.id);
      ancestors.forEach((id) => ancestorIds.add(id));
    }
    const path = [...ancestors, node.id];
    const children = node.children
      .map((child) => visit(child, path))
      .filter((child): child is LinkedNode<T> => child !== null);
    return isSelfMatch || children.length > 0 ? { ...node, children } : null;
  }

  const pruned = roots
    .map((root) => visit(root, []))
    .filter((root): root is LinkedNode<T> => root !== null);
  return { roots: pruned, matchedIds, ancestorIds };
}
