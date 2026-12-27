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
import { useNetworkSearch } from '../hooks';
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

function useHierarchy(data: TreeData): Hierarchy {
  const t = useTranslations('network.tree');
  return React.useMemo(
    () =>
      buildHierarchy(buildNodes(data, { rootName: t('rootLabel'), groupName: t('groupLabel') })),
    [data, t]
  );
}

function useVisibleRows(
  hierarchy: Hierarchy,
  filter: FilterResult | null,
  state: { expanded: Set<string>; limits: Record<string, number> }
): TreeRow[] {
  const { expanded, limits } = state;
  return React.useMemo(
    () =>
      flattenVisible(filter ? filter.roots : hierarchy.roots, {
        expanded,
        limits,
        pageFirst: PAGE_FIRST,
        paging: !filter
      }),
    [filter, hierarchy, expanded, limits]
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
  const hierarchy = useHierarchy(data);
  const expansion = useTreeExpansion(hierarchy, selectedId);
  const [query, setQuery] = useNetworkSearch();

  const needle = normalizeQuery(query);
  const filter = React.useMemo(
    () => (needle ? filterHierarchy(hierarchy.roots, needle) : null),
    [hierarchy, needle]
  );
  const rows = useVisibleRows(hierarchy, filter, expansion);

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

  // Open every branch on the path to a match
  const { openAll } = expansion;
  React.useEffect(() => {
    if (filter) openAll(filter.ancestorIds);
  }, [filter, openAll]);

  return {
    query,
    needle,
    rows,
    totals,
    allOpen,
    tabbableId: findTabbableId(rows, focusedId, selectedId),
    people: totals.agents + totals.traders + data.unlinked.length,
    matched: countMatchedPeople(hierarchy, filter),
    toggle: expansion.toggle,
    toggleAll: () => expansion.toggleAll(allExpandable, allOpen),
    handleQuery: (value: string) => void setQuery(value),
    activate,
    handleKeyDown,
    setFocusedId
  };
}
