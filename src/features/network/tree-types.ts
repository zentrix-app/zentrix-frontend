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

export type NodeData =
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
