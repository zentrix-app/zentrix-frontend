import * as React from 'react';
import { ROOT_ID, type Hierarchy } from '../tree';
import { initialView } from './tree-view-state';

export function useTreeExpansion(hierarchy: Hierarchy, selectedId: string, pageFirst: number) {
  const [view] = React.useState(() => initialView(hierarchy, selectedId, pageFirst));
  const [expanded, setExpanded] = React.useState<Set<string>>(view.expanded);
  const [limits, setLimits] = React.useState<Record<string, number>>(view.limits);

  const setOpen = React.useCallback((id: string, open: boolean): void => {
    setExpanded((prev) => {
      if (prev.has(id) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const toggle = (id: string): void => setOpen(id, !expanded.has(id));

  const openAll = React.useCallback(
    (ids: Iterable<string>): void => setExpanded((prev) => new Set([...prev, ...ids])),
    []
  );

  const toggleAll = (allExpandable: string[], allOpen: boolean): void =>
    setExpanded(allOpen ? new Set([ROOT_ID]) : new Set(allExpandable));

  const revealMore = (parentId: string, count: number): void =>
    setLimits((prev) => ({ ...prev, [parentId]: count }));

  return { expanded, limits, setOpen, toggle, openAll, toggleAll, revealMore };
}
