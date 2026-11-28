import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import {
  buildHierarchy,
  buildNodes,
  expandableIds,
  filterHierarchy,
  flattenVisible,
  isPerson,
  normalizeQuery,
  PAGE_FIRST,
  ROOT_ID,
  type TreeData,
  type TreeRow
} from '../tree';
import type { TreeTotals } from './tree-row-card';
import { computeTotals, initialView } from './tree-view-state';

interface UseNetworkTreeArgs {
  data: TreeData;
  selectedId: string;
  onSelect: (id: string | null) => void;
  listRef: React.RefObject<HTMLDivElement | null>;
}

export function useNetworkTree({ data, selectedId, onSelect, listRef }: UseNetworkTreeArgs) {
  const t = useTranslations('network');
  const { mode } = data;
  // Copy that differs by mode lives under `branch.tree`
  const copy = mode === 'branch' ? 'branch.tree' : 'tree';
  const pageFirst = PAGE_FIRST[mode];
  const unlinkedCount = data.mode === 'network' ? data.unlinked.length : 0;

  const hierarchy = React.useMemo(
    () =>
      buildHierarchy(
        buildNodes(data, {
          rootName: t(`${copy}.rootLabel`),
          groupName: t('tree.groupLabel')
        })
      ),
    [data, copy, t]
  );

  const [query, setQuery] = React.useState('');
  const [view] = React.useState(() => initialView(hierarchy, selectedId, pageFirst));
  const [expanded, setExpanded] = React.useState<Set<string>>(view.expanded);
  const [limits, setLimits] = React.useState<Record<string, number>>(view.limits);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);

  const needle = normalizeQuery(query);
  const filter = React.useMemo(
    () => (needle ? filterHierarchy(hierarchy.roots, needle) : null),
    [hierarchy, needle]
  );
  const rows = React.useMemo(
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

  const totals: TreeTotals = React.useMemo(() => computeTotals(data), [data]);
  const allExpandable = React.useMemo(() => expandableIds(hierarchy.roots), [hierarchy]);
  const allOpen = allExpandable.every((id) => expanded.has(id));

  const tabbableId =
    rows.find((r) => r.id === focusedId)?.id ??
    rows.find((r) => r.id === selectedId)?.id ??
    rows[0]?.id;

  function setOpen(id: string, open: boolean): void {
    setExpanded((prev) => {
      if (prev.has(id) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggle(id: string): void {
    setOpen(id, !expanded.has(id));
  }

  function handleQuery(value: string): void {
    setQuery(value);
    const next = normalizeQuery(value);
    if (!next) return;
    // Open every branch on the path to a match
    const { ancestorIds } = filterHierarchy(hierarchy.roots, next);
    setExpanded((prev) => new Set([...prev, ...ancestorIds]));
  }

  function toggleAll(): void {
    setExpanded(allOpen ? new Set([ROOT_ID]) : new Set(allExpandable));
  }

  function focusRow(id: string | undefined): void {
    if (!id) return;
    setFocusedId(id);
    listRef.current?.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(id)}"]`)?.focus();
  }

  function activate(row: TreeRow): void {
    if (row.type === 'more') {
      const parentId = row.parentId ?? '';
      setLimits((prev) => ({ ...prev, [parentId]: row.shown + row.next }));
      // Last page removes this row, so hand focus to the first revealed trader
      const firstNew = hierarchy.byId.get(parentId)?.children[row.shown]?.id;
      const hadFocus = document.activeElement?.getAttribute('data-row-id') === row.id;
      if (hadFocus && row.shown + row.next >= row.total) {
        requestAnimationFrame(() => focusRow(firstNew));
      }
      return;
    }
    if (row.type === 'remind') {
      toast.success(t('unlinked.reminded', { count: row.count }));
      return;
    }
    const { node } = row;
    if (!isPerson(node.kind)) {
      if (row.expandable) toggle(node.id);
      return;
    }
    // Click again to deselect, like the old directory
    if (selectedId === node.id) {
      onSelect(null);
      return;
    }
    onSelect(node.id);
    if (node.kind === 'agent' && row.expandable) setOpen(node.id, true);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>, row: TreeRow): void {
    const index = rows.findIndex((r) => r.id === row.id);
    const isOpenable = row.type === 'node' && row.expandable;

    const keyActions: Record<string, () => void> = {
      Enter: () => activate(row),
      ' ': () => activate(row),
      ArrowDown: () => focusRow(rows[index + 1]?.id),
      ArrowUp: () => focusRow(rows[index - 1]?.id),
      Home: () => focusRow(rows[0]?.id),
      End: () => focusRow(rows[rows.length - 1]?.id),
      ArrowRight: () => {
        if (isOpenable && !row.expanded) setOpen(row.id, true);
        else if (isOpenable) focusRow(rows[index + 1]?.id);
      },
      ArrowLeft: () => {
        if (isOpenable && row.expanded) setOpen(row.id, false);
        else focusRow(row.parentId ?? undefined);
      }
    };

    const action = keyActions[e.key];
    if (action) {
      action();
      e.preventDefault();
    }
  }

  // Result count covers people only, not the root row or the unlinked group
  const people = totals.agents + totals.traders + unlinkedCount;
  const matched = filter
    ? [...filter.matchedIds].filter((id) => {
        const kind = hierarchy.byId.get(id)?.kind;
        return !!kind && isPerson(kind);
      }).length
    : 0;

  return {
    mode,
    copy,
    query,
    needle,
    rows,
    totals,
    allOpen,
    tabbableId,
    people,
    matched,
    toggle,
    toggleAll,
    handleQuery,
    activate,
    handleKeyDown,
    setFocusedId
  };
}
