import { buildHierarchyIndex } from '@/lib/tree/hierarchy';
import {
  TreeTier,
  ROOT_ID,
  UNLINKED_ID,
  type Hierarchy,
  type NetworkTreeNode,
  type TreeData,
  type TreeLabels
} from './tree-types';

// Flat parentId list, the same shape the API tree returns
export function buildNodes(data: TreeData, labels: TreeLabels): NetworkTreeNode[] {
  const nodes: NetworkTreeNode[] = [
    {
      kind: 'root',
      root: data.root,
      id: ROOT_ID,
      parentId: null,
      tier: TreeTier.F0,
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
      tier: TreeTier.F1,
      name: agent.name,
      keys: [agent.email]
    });
    for (const trader of agent.traders) {
      nodes.push({
        kind: 'trader',
        trader,
        id: trader.id,
        parentId: agent.id,
        tier: TreeTier.F2,
        name: trader.name,
        keys: [trader.email, trader.account]
      });
    }
  }
  // An empty group says nothing
  if (data.unlinked.length === 0) return nodes;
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

export function buildHierarchy(nodes: NetworkTreeNode[]): Hierarchy {
  const { roots, byId } = buildHierarchyIndex(nodes, {
    getId: (node) => node.id,
    getParentId: (node) => node.parentId
  });
  return { roots, byId, total: nodes.length };
}
