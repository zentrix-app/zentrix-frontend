import { Tier, type TreeNode } from './types';

export interface HierarchyNode extends TreeNode {
  children: HierarchyNode[];
  totalDescendants: number;
}

export type TierCounts = Record<Tier, number>;

interface EdgeLike {
  source: string;
  target: string;
}

export interface HierarchyBuild {
  rootNodes: HierarchyNode[];
  totalCount: number;
  tierCounts: TierCounts;
}

export interface HierarchyFilter {
  filteredRoots: HierarchyNode[];
  matchedNodeIds: Set<string>;
  isFiltering: boolean;
}

const EXPANDED_BY_DEFAULT_TIERS: ReadonlySet<Tier> = new Set([Tier.F0, Tier.F1]);

export function getNodeTier(node: TreeNode): Tier {
  return node.tier || node.type || node.tierLabel || Tier.F1;
}

/** Roots and agent tiers start expanded; traders (leaves) do not. */
export function getDefaultExpandedIds(nodes: TreeNode[]): Set<string> {
  return new Set(
    nodes
      .filter((node) => !node.parentId || EXPANDED_BY_DEFAULT_TIERS.has(node.type))
      .map((node) => node.id)
  );
}

/** Fills in a missing `parentId` from the edge list (the last edge into a node wins). */
export function attachParents(nodes: TreeNode[], edges: readonly EdgeLike[]): TreeNode[] {
  const parentByTarget = new Map<string, string>();
  for (const edge of edges) {
    if (edge.source && edge.target) parentByTarget.set(edge.target, edge.source);
  }
  return nodes.map((node) => ({ ...node, parentId: node.parentId ?? parentByTarget.get(node.id) }));
}

function countDescendants(node: HierarchyNode): number {
  let count = 0;
  for (const child of node.children) count += 1 + countDescendants(child);
  node.totalDescendants = count;
  return count;
}

export function buildHierarchy(nodes: TreeNode[]): HierarchyBuild {
  const byId = new Map<string, HierarchyNode>();
  const tierCounts: TierCounts = { [Tier.F0]: 0, [Tier.F1]: 0, [Tier.F2]: 0 };

  for (const node of nodes) {
    const tier = getNodeTier(node);
    tierCounts[tier]++;
    byId.set(node.id, { ...node, children: [], totalDescendants: 0 });
  }

  const rootNodes: HierarchyNode[] = [];
  for (const node of nodes) {
    const current = byId.get(node.id);
    if (!current) continue;
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (parent) parent.children.push(current);
    else rootNodes.push(current);
  }

  rootNodes.forEach(countDescendants);
  return { rootNodes, totalCount: nodes.length, tierCounts };
}

function matchesQuery(node: TreeNode, query: string): boolean {
  const haystacks = [node.label, node.email, node.id, node.walletAddress, getNodeTier(node)];
  return haystacks.some((value) => (value || '').toLowerCase().includes(query));
}

/** Prunes the tree to matching nodes plus the ancestor chain of each match. */
export function filterHierarchy(roots: HierarchyNode[], searchQuery: string): HierarchyFilter {
  const query = searchQuery.trim().toLowerCase();
  if (!query) return { filteredRoots: roots, matchedNodeIds: new Set(), isFiltering: false };

  const matchedIds = new Set<string>();
  const ancestorIds = new Set<string>();

  function visit(node: HierarchyNode, ancestors: string[]): HierarchyNode | null {
    const isSelfMatch = matchesQuery(node, query);
    if (isSelfMatch) {
      matchedIds.add(node.id);
      ancestors.forEach((id) => ancestorIds.add(id));
    }

    const path = [...ancestors, node.id];
    const children = node.children
      .map((child) => visit(child, path))
      .filter((child): child is HierarchyNode => child !== null);

    return isSelfMatch || children.length > 0 ? { ...node, children } : null;
  }

  const filteredRoots = roots
    .map((root) => visit(root, []))
    .filter((root): root is HierarchyNode => root !== null);

  return {
    filteredRoots,
    matchedNodeIds: new Set([...matchedIds, ...ancestorIds]),
    isFiltering: true
  };
}

export interface MemberSelection {
  descendants: TreeNode[];
  counts: { f1: number; f2: number };
}

/** Members shown under the active node: F0 sees everyone, an F1 sees its own traders. */
export function selectMembers(
  nodes: TreeNode[] | undefined,
  activeNodeId: string
): MemberSelection {
  const empty: MemberSelection = { descendants: [], counts: { f1: 0, f2: 0 } };
  if (!nodes) return empty;

  if (activeNodeId === Tier.F0) {
    return {
      descendants: nodes.filter((node) => node.id !== Tier.F0),
      counts: {
        f1: nodes.filter((node) => node.type === Tier.F1).length,
        f2: nodes.filter((node) => node.type === Tier.F2).length
      }
    };
  }
  if (activeNodeId.startsWith(Tier.F1)) {
    const children = nodes.filter((node) => node.parentId === activeNodeId);
    return {
      descendants: children,
      counts: { f1: 0, f2: children.filter((node) => node.type === Tier.F2).length }
    };
  }
  return empty;
}
