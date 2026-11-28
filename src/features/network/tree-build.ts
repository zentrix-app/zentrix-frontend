import {
  ROOT_ID,
  UNLINKED_ID,
  type Hierarchy,
  type HierarchyNode,
  type NetworkTreeNode,
  type TreeData,
  type TreeLabels
} from './tree-types';
import type { BranchRoot, BranchTrader } from './types';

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
