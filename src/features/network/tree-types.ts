import type { F1Agent, NetworkOverview, NetworkRoot, NetworkTrader, UnlinkedTrader } from './types';

export const ROOT_ID = 'root';
export const UNLINKED_ID = 'unlinked';

// F2 rows shown per parent before "show more", then the step size
export const PAGE_FIRST = 6;
export const PAGE_STEP = 10;

export enum TreeTier {
  F0 = 'F0',
  F1 = 'F1',
  F2 = 'F2'
}

export type NodeData =
  | { kind: 'root'; root: NetworkRoot }
  | { kind: 'agent'; agent: F1Agent }
  | { kind: 'trader'; trader: NetworkTrader }
  | { kind: 'group' }
  | { kind: 'unlinked'; trader: UnlinkedTrader };

export type NetworkTreeNode = NodeData & {
  id: string;
  parentId: string | null;
  tier: TreeTier | null;
  name: string;
  // Searched besides the name: email, account number
  keys: string[];
};

export type HierarchyNode = NetworkTreeNode & {
  children: HierarchyNode[];
  totalDescendants: number;
};

export type TreeData = Pick<NetworkOverview, 'root' | 'agents' | 'unlinked'>;

export interface TreeLabels {
  rootName: string;
  groupName: string;
}

// Selectable people, as opposed to the root and the unlinked group
export function isPerson(kind: NodeData['kind']): boolean {
  return kind === 'agent' || kind === 'trader' || kind === 'unlinked';
}

export interface Hierarchy {
  roots: HierarchyNode[];
  byId: Map<string, HierarchyNode>;
  total: number;
}

export interface FilterResult {
  roots: HierarchyNode[];
  matchedIds: Set<string>;
  ancestorIds: Set<string>;
}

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
  | (RowBase & { type: 'more'; shown: number; total: number; next: number });

export interface FlattenOptions {
  expanded: Set<string>;
  limits: Record<string, number>;
  pageFirst: number;
  // While searching every match is shown, without paging
  paging: boolean;
}
