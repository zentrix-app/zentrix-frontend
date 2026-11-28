import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  buildHierarchy,
  buildNodes,
  expandableIds,
  filterHierarchy,
  flattenVisible,
  isPerson,
  normalizeQuery,
  PAGE_FIRST,
  type FilterResult,
  type Hierarchy,
  type TreeData,
  type TreeRow
} from '../tree';
import type { TreeTotals } from './tree-row-card';
import { computeTotals } from './tree-view-state';
import { useTreeExpansion } from './use-tree-expansion';
import { useTreeRowActions } from './use-tree-row-actions';

interface UseNetworkTreeArgs {
  data: TreeData;
  selectedId: string;
  onSelect: (id: string | null) => void;
  listRef: React.RefObject<HTMLDivElement | null>;
}

// Copy that differs by mode lives under `branch.tree`
const BRANCH_COPY = 'branch.tree';
const NETWORK_COPY = 'tree';

function useHierarchy(data: TreeData, copy: string): Hierarchy {
  const t = useTranslations('network');
  return React.useMemo(
    () =>
      buildHierarchy(
        buildNodes(data, { rootName: t(`${copy}.rootLabel`), groupName: t('tree.groupLabel') })
      ),
    [data, copy, t]
  );
}

function useVisibleRows(
  hierarchy: Hierarchy,
  filter: FilterResult | null,
  state: { expanded: Set<string>; limits: Record<string, number> },
  pageFirst: number,
  unlinkedCount: number
): TreeRow[] {
  const { expanded, limits } = state;
  return React.useMemo(
    () =>
      flattenVisible(filter ? filter.roots : hierarchy.roots, {
        expanded,
        limits,
        pageFirst,
        paging: !filter,
        canRemind: !filter && unlinkedCount > 0
      }),
    [filter, hierarchy, expanded, limits, pageFirst, unlinkedCount]
  );
}

function findTabbableId(
  rows: TreeRow[],
  focusedId: string | null,
  selectedId: string
): string | undefined {
  return (
    rows.find((r) => r.id === focusedId)?.id ??
    rows.find((r) => r.id === selectedId)?.id ??
    rows[0]?.id
  );
}

// Result count covers people only, not the root row or the unlinked group
function countMatchedPeople(hierarchy: Hierarchy, filter: FilterResult | null): number {
  if (!filter) return 0;
  return [...filter.matchedIds].filter((id) => {
    const kind = hierarchy.byId.get(id)?.kind;
    return !!kind && isPerson(kind);
  }).length;
}

export function useNetworkTree({ data, selectedId, onSelect, listRef }: UseNetworkTreeArgs) {
  const { mode } = data;
  const copy = mode === 'branch' ? BRANCH_COPY : NETWORK_COPY;
  const pageFirst = PAGE_FIRST[mode];
  const unlinkedCount = data.mode === 'network' ? data.unlinked.length : 0;

  const hierarchy = useHierarchy(data, copy);
  const expansion = useTreeExpansion(hierarchy, selectedId, pageFirst);
  const [query, setQuery] = React.useState('');

  const needle = normalizeQuery(query);
  const filter = React.useMemo(
    () => (needle ? filterHierarchy(hierarchy.roots, needle) : null),
    [hierarchy, needle]
  );
  const rows = useVisibleRows(hierarchy, filter, expansion, pageFirst, unlinkedCount);

  const totals: TreeTotals = React.useMemo(() => computeTotals(data), [data]);
  const allExpandable = React.useMemo(() => expandableIds(hierarchy.roots), [hierarchy]);
  const allOpen = allExpandable.every((id) => expansion.expanded.has(id));

  const { focusedId, setFocusedId, activate, handleKeyDown } = useTreeRowActions({
    hierarchy,
    rows,
    selectedId,
    onSelect,
    listRef,
    ...expansion
  });

  function handleQuery(value: string): void {
    setQuery(value);
    const next = normalizeQuery(value);
    if (!next) return;
    // Open every branch on the path to a match
    expansion.openAll(filterHierarchy(hierarchy.roots, next).ancestorIds);
  }

  return {
    mode,
    copy,
    query,
    needle,
    rows,
    totals,
    allOpen,
    tabbableId: findTabbableId(rows, focusedId, selectedId),
    people: totals.agents + totals.traders + unlinkedCount,
    matched: countMatchedPeople(hierarchy, filter),
    toggle: expansion.toggle,
    toggleAll: () => expansion.toggleAll(allExpandable, allOpen),
    handleQuery,
    activate,
    handleKeyDown,
    setFocusedId
  };
}
