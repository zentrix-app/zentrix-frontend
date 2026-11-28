import { isPerson, type Hierarchy, type TreeRow } from '../tree';

export const ROW_ID_ATTR = 'data-row-id';

type MoreRow = Extract<TreeRow, { type: 'more' }>;
type NodeRow = Extract<TreeRow, { type: 'node' }>;

export interface ActivationDeps {
  hierarchy: Hierarchy;
  selectedId: string;
  onSelect: (id: string | null) => void;
  setOpen: (id: string, open: boolean) => void;
  toggle: (id: string) => void;
  revealMore: (parentId: string, count: number) => void;
  focusRow: (id: string | undefined) => void;
  remind: (count: number) => void;
}

function activateMore(row: MoreRow, deps: ActivationDeps): void {
  const parentId = row.parentId ?? '';
  const revealed = row.shown + row.next;
  deps.revealMore(parentId, revealed);
  // Last page removes this row, so hand focus to the first revealed trader
  const hadFocus = document.activeElement?.getAttribute(ROW_ID_ATTR) === row.id;
  if (!hadFocus || revealed < row.total) return;
  const firstNew = deps.hierarchy.byId.get(parentId)?.children[row.shown]?.id;
  requestAnimationFrame(() => deps.focusRow(firstNew));
}

function activateNode(row: NodeRow, deps: ActivationDeps): void {
  const { node } = row;
  if (!isPerson(node.kind)) {
    if (row.expandable) deps.toggle(node.id);
    return;
  }
  // Click again to deselect, like the old directory
  if (deps.selectedId === node.id) {
    deps.onSelect(null);
    return;
  }
  deps.onSelect(node.id);
  if (node.kind === 'agent' && row.expandable) deps.setOpen(node.id, true);
}

/** Runs the primary action of a row (select, toggle, reveal more, remind). */
export function activateRow(row: TreeRow, deps: ActivationDeps): void {
  if (row.type === 'more') activateMore(row, deps);
  else if (row.type === 'remind') deps.remind(row.count);
  else activateNode(row, deps);
}
