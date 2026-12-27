import { sumMetrics } from '../mappers';
import { TreeMode, PAGE_STEP, ROOT_ID, type Hierarchy, type TreeData } from '../tree';
import type { TreeTotals } from './tree-row-card';

// Opens the root plus the branch holding the selection, paged far enough to show it
export function initialView(hierarchy: Hierarchy, selectedId: string, pageFirst: number) {
  const expanded = new Set([ROOT_ID]);
  const limits: Record<string, number> = {};
  const node = hierarchy.byId.get(selectedId);
  if (node?.kind === 'agent') expanded.add(node.id);
  const isLeaf =
    node?.kind === 'trader' || node?.kind === 'unlinked' || node?.kind === 'branchTrader';
  if (isLeaf && node.parentId) {
    const parent = hierarchy.byId.get(node.parentId);
    expanded.add(node.parentId);
    const index = parent?.children.findIndex((c) => c.id === node.id) ?? 0;
    if (index >= pageFirst) {
      limits[node.parentId] =
        pageFirst + Math.ceil((index + 1 - pageFirst) / PAGE_STEP) * PAGE_STEP;
    }
  }
  return { expanded, limits };
}

export function computeTotals(data: TreeData): TreeTotals {
  return data.mode === TreeMode.NETWORK
    ? {
        agents: data.agents.length,
        traders: data.agents.reduce((sum, a) => sum + a.traders.length, 0),
        unlinkedLots: sumMetrics(data.unlinked.map((trader) => trader.lots))
      }
    : { agents: 0, traders: data.traders.length, unlinkedLots: 0 };
}
