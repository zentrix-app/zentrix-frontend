import { sumMetrics } from '../mappers';
import { PAGE_FIRST, PAGE_STEP, ROOT_ID, type Hierarchy, type TreeData } from '../tree';
import type { TreeTotals } from './tree-row-card';

// Opens the root plus the branch holding the selection, paged far enough to show it
export function initialView(hierarchy: Hierarchy, selectedId: string) {
  const expanded = new Set([ROOT_ID]);
  const limits: Record<string, number> = {};
  const node = hierarchy.byId.get(selectedId);
  if (node?.kind === 'agent') expanded.add(node.id);
  const isLeaf = node?.kind === 'trader' || node?.kind === 'unlinked';
  if (isLeaf && node.parentId) {
    const parent = hierarchy.byId.get(node.parentId);
    expanded.add(node.parentId);
    const index = parent?.children.findIndex((c) => c.id === node.id) ?? 0;
    if (index >= PAGE_FIRST) {
      limits[node.parentId] =
        PAGE_FIRST + Math.ceil((index + 1 - PAGE_FIRST) / PAGE_STEP) * PAGE_STEP;
    }
  }
  return { expanded, limits };
}

export function computeTotals(data: TreeData): TreeTotals {
  return {
    agents: data.agents.length,
    traders: data.agents.reduce((sum, a) => sum + a.traders.length, 0),
    unlinkedKept: sumMetrics(data.unlinked.map((trader) => trader.youKeep))
  };
}
