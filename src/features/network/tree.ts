import type {
  BranchRoot,
  BranchTrader,
  F1Agent,
  NetworkRoot,
  NetworkTrader,
  UnlinkedTrader
} from './types';

export const ROOT_ID = 'root';
export const UNLINKED_ID = 'unlinked';

// network = F0 sees F0 → F1 → F2; branch = an F1 sees only F1 → F2
export enum TreeModeEnum {
  NETWORK = 'network',
  BRANCH = 'branch'
}
export type TreeMode = TreeModeEnum | 'network' | 'branch';
export const TreeMode = TreeModeEnum;

// F2 rows shown per parent before "show more", then the step size
export const PAGE_FIRST: Record<TreeMode, number> = { network: 6, branch: 10 };
export const PAGE_STEP = 10;

export enum TreeTierEnum {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}
export type TreeTier = TreeTierEnum | 'F0' | 'F1' | 'F2';
export const TreeTier = TreeTierEnum;

type NodeData =
  | { kind: 'root'; root: NetworkRoot }
  | { kind: 'agent'; agent: F1Agent }
  | { kind: 'trader'; trader: NetworkTrader }
  | { kind: 'group' }
  | { kind: 'unlinked'; trader: UnlinkedTrader }
  | { kind: 'branchRoot'; root: BranchRoot }
  | { kind: 'branchTrader'; trader: BranchTrader };

export type NetworkTreeNode = NodeData & {
  id: string;
  parentId: string | null;
  tier: TreeTier | null;
  name: string;
  // Searched besides the name: email, account number, referral code
  keys: string[];
};

export type HierarchyNode = NetworkTreeNode & {
  children: HierarchyNode[];
  totalDescendants: number;
};

export type TreeData =
  | { mode: 'network'; root: NetworkRoot; agents: F1Agent[]; unlinked: UnlinkedTrader[] }
  | { mode: 'branch'; root: BranchRoot; traders: BranchTrader[] };

export interface TreeLabels {
  rootName: string;
  groupName: string;
}

// Selectable people, as opposed to the root and the unlinked group
export function isPerson(kind: NodeData['kind']): boolean {
  return kind === 'agent' || kind === 'trader' || kind === 'unlinked' || kind === 'branchTrader';
}

// Branch view: the F1 themself at the root, their F2 traders below, nothing above
function buildBranchNodes(
  root: BranchRoot,
  traders: BranchTrader[],
  rootName: string
): NetworkTreeNode[] {
  const nodes: NetworkTreeNode[] = [
    { kind: 'branchRoot', root, id: ROOT_ID, parentId: null, tier: 'F1', name: rootName, keys: [] }
  ];
  for (const trader of traders) {
    nodes.push({
      kind: 'branchTrader',
      trader,
      id: trader.id,
      parentId: ROOT_ID,
      tier: 'F2',
      name: trader.name,
      keys: [trader.email, trader.account]
    });
  }
  return nodes;
}

// Flat parentId list, the same shape the API tree returns
export function buildNodes(data: TreeData, labels: TreeLabels): NetworkTreeNode[] {
  if (data.mode === 'branch') return buildBranchNodes(data.root, data.traders, labels.rootName);
  const nodes: NetworkTreeNode[] = [
    {
      kind: 'root',
      root: data.root,
      id: ROOT_ID,
      parentId: null,
      tier: 'F0',
      name: labels.rootName,
      keys: []
    }
  ];
  for (const agent of data.agents) {
    nodes.push({
      kind: 'agent',
      agent,
      id: agent.id,
      parentId: ROOT_ID,
      tier: 'F1',
      name: agent.name,
      keys: [agent.code, agent.email]
    });
    for (const trader of agent.traders) {
      nodes.push({
        kind: 'trader',
        trader,
        id: trader.id,
        parentId: agent.id,
        tier: 'F2',
        name: trader.name,
        keys: [trader.email, trader.account]
      });
    }
  }
  nodes.push({
    kind: 'group',
    id: UNLINKED_ID,
    parentId: ROOT_ID,
    tier: null,
    name: labels.groupName,
    keys: []
  });
  for (const trader of data.unlinked) {
    nodes.push({
      kind: 'unlinked',
      trader,
      id: trader.id,
      parentId: UNLINKED_ID,
      tier: null,
      name: trader.name,
      keys: [trader.email, trader.account]
    });
  }
  return nodes;
}

export interface Hierarchy {
  roots: HierarchyNode[];
  byId: Map<string, HierarchyNode>;
  total: number;
}

function countDescendants(node: HierarchyNode): number {
  node.totalDescendants = node.children.reduce(
    (sum, child) => sum + 1 + countDescendants(child),
    0
  );
  return node.totalDescendants;
}

export function buildHierarchy(nodes: NetworkTreeNode[]): Hierarchy {
  const byId = new Map<string, HierarchyNode>();
  for (const node of nodes) byId.set(node.id, { ...node, children: [], totalDescendants: 0 });

  const roots: HierarchyNode[] = [];
  for (const node of nodes) {
    const self = byId.get(node.id);
    const parent = node.parentId ? byId.get(node.parentId) : undefined;
    if (!self) continue;
    if (parent) parent.children.push(self);
    else roots.push(self);
  }

  roots.forEach(countDescendants);

  return { roots, byId, total: nodes.length };
}

/* ---------- Search ---------- */

function foldChar(char: string): string {
  return char
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

// Diacritic-free, lowercase; keeps one char per source char so indexes line up
export function foldForSearch(value: string): string {
  return Array.from(value.normalize('NFC'), (char) => foldChar(char).charAt(0) || char).join('');
}

export function normalizeQuery(query: string): string {
  return foldForSearch(query.trim());
}

// [start, end) of the match inside `text`, or null
export function matchRange(text: string, needle: string): [number, number] | null {
  if (!needle) return null;
  const index = foldForSearch(text).indexOf(needle);
  return index < 0 ? null : [index, index + needle.length];
}

export function nodeMatches(node: NetworkTreeNode, needle: string): boolean {
  if (matchRange(node.name, needle)) return true;
  if (node.keys.some((key) => matchRange(key, needle))) return true;
  return !!node.tier && node.tier.toLowerCase().includes(needle);
}

export interface FilterResult {
  roots: HierarchyNode[];
  matchedIds: Set<string>;
  ancestorIds: Set<string>;
}

// Prunes the tree to matches plus their ancestor chains
export function filterHierarchy(roots: HierarchyNode[], needle: string): FilterResult {
  const matchedIds = new Set<string>();
  const ancestorIds = new Set<string>();

  function visit(node: HierarchyNode, ancestors: string[]): HierarchyNode | null {
    const self = nodeMatches(node, needle);
    if (self) {
      matchedIds.add(node.id);
      ancestors.forEach((id) => ancestorIds.add(id));
    }
    const path = [...ancestors, node.id];
    const children = node.children
      .map((child) => visit(child, path))
      .filter((child): child is HierarchyNode => child !== null);
    return self || children.length ? { ...node, children } : null;
  }

  const filtered = roots
    .map((root) => visit(root, []))
    .filter((root): root is HierarchyNode => root !== null);
  return { roots: filtered, matchedIds, ancestorIds };
}

/* ---------- Visible rows ---------- */

export interface LineSpec {
  show: boolean;
  dashed: boolean;
}

interface RowBase {
  id: string;
  parentId: string | null;
  depth: number;
  // One rail per ancestor level that still has siblings below this row
  rails: LineSpec[];
  elbow: { last: boolean; dashed: boolean } | null;
  posInSet: number;
  setSize: number;
}

export type TreeRow =
  | (RowBase & {
      type: 'node';
      node: HierarchyNode;
      expandable: boolean;
      expanded: boolean;
      // Stem down to the first visible child
      stem: LineSpec | null;
    })
  | (RowBase & { type: 'more'; shown: number; total: number; next: number })
  | (RowBase & { type: 'remind'; count: number });

export interface FlattenOptions {
  expanded: Set<string>;
  limits: Record<string, number>;
  pageFirst: number;
  // While searching every match is shown, without paging
  paging: boolean;
  canRemind: boolean;
}

export function flattenVisible(roots: HierarchyNode[], options: FlattenOptions): TreeRow[] {
  const rows: TreeRow[] = [];

  function walk(
    node: HierarchyNode,
    depth: number,
    rails: LineSpec[],
    place: { pos: number; size: number; last: boolean; dashed: boolean } | null
  ): void {
    const expandable = node.children.length > 0;
    const expanded = expandable && options.expanded.has(node.id);
    const isGroup = node.kind === 'group';
    rows.push({
      type: 'node',
      id: node.id,
      parentId: node.parentId,
      node,
      depth,
      rails,
      elbow: place ? { last: place.last, dashed: place.dashed || isGroup } : null,
      posInSet: place?.pos ?? 1,
      setSize: place?.size ?? 1,
      expandable,
      expanded,
      stem: expanded ? { show: true, dashed: isGroup } : null
    });
    if (!expanded) return;

    const limit = options.limits[node.id] ?? options.pageFirst;
    const paged =
      options.paging && (node.kind === 'agent' || node.kind === 'branchRoot' || isGroup);
    const visible = paged ? node.children.slice(0, limit) : node.children;
    const hasMore = paged && visible.length < node.children.length;
    const hasRemind = isGroup && options.canRemind;
    const size = visible.length + (hasMore ? 1 : 0) + (hasRemind ? 1 : 0);
    // Children inherit our rails plus ours, which continues while we have siblings below
    const childRails = place ? [...rails, { show: !place.last, dashed: place.dashed }] : rails;

    visible.forEach((child, i) => {
      walk(child, depth + 1, childRails, {
        pos: i + 1,
        size,
        last: i + 1 === size,
        dashed: isGroup
      });
    });

    const base = { parentId: node.id, depth: depth + 1, rails: childRails, setSize: size };
    if (hasMore) {
      const pos = visible.length + 1;
      rows.push({
        ...base,
        type: 'more',
        id: `${node.id}::more`,
        elbow: { last: pos === size, dashed: isGroup },
        posInSet: pos,
        shown: visible.length,
        total: node.children.length,
        next: Math.min(PAGE_STEP, node.children.length - visible.length)
      });
    }
    if (hasRemind) {
      rows.push({
        ...base,
        type: 'remind',
        id: `${node.id}::remind`,
        elbow: { last: true, dashed: true },
        posInSet: size,
        count: node.children.length
      });
    }
  }

  roots.forEach((root) => walk(root, 0, [], null));
  return rows;
}

// Every node that can open: the root, each F1 with traders and the unlinked group
export function expandableIds(roots: HierarchyNode[]): string[] {
  const out: string[] = [];
  function visit(node: HierarchyNode): void {
    if (!node.children.length) return;
    out.push(node.id);
    node.children.forEach(visit);
  }
  roots.forEach(visit);
  return out;
}
