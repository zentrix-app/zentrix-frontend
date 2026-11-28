import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { isPerson, type Hierarchy, type TreeRow } from '../tree';

const ROW_ID_ATTR = 'data-row-id';

interface RowActionsArgs {
  hierarchy: Hierarchy;
  rows: TreeRow[];
  selectedId: string;
  onSelect: (id: string | null) => void;
  listRef: React.RefObject<HTMLDivElement | null>;
  setOpen: (id: string, open: boolean) => void;
  toggle: (id: string) => void;
  revealMore: (parentId: string, count: number) => void;
}

export function useTreeRowActions(args: RowActionsArgs) {
  const { hierarchy, rows, selectedId, onSelect, listRef, setOpen, toggle, revealMore } = args;
  const t = useTranslations('network');
  const [focusedId, setFocusedId] = React.useState<string | null>(null);

  function focusRow(id: string | undefined): void {
    if (!id) return;
    setFocusedId(id);
    listRef.current?.querySelector<HTMLElement>(`[${ROW_ID_ATTR}="${CSS.escape(id)}"]`)?.focus();
  }

  function activateMore(row: Extract<TreeRow, { type: 'more' }>): void {
    const parentId = row.parentId ?? '';
    const revealed = row.shown + row.next;
    revealMore(parentId, revealed);
    // Last page removes this row, so hand focus to the first revealed trader
    const hadFocus = document.activeElement?.getAttribute(ROW_ID_ATTR) === row.id;
    if (!hadFocus || revealed < row.total) return;
    const firstNew = hierarchy.byId.get(parentId)?.children[row.shown]?.id;
    requestAnimationFrame(() => focusRow(firstNew));
  }

  function activateNode(row: Extract<TreeRow, { type: 'node' }>): void {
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

  const activators = new Map<TreeRow['type'], (row: TreeRow) => void>([
    ['more', (row) => row.type === 'more' && activateMore(row)],
    [
      'remind',
      (row) => row.type === 'remind' && toast.success(t('unlinked.reminded', { count: row.count }))
    ],
    ['node', (row) => row.type === 'node' && activateNode(row)]
  ]);

  function activate(row: TreeRow): void {
    activators.get(row.type)?.(row);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>, row: TreeRow): void {
    const index = rows.findIndex((r) => r.id === row.id);
    const isOpenable = row.type === 'node' && row.expandable;
    const focusAt = (offset: number): void => focusRow(rows[index + offset]?.id);

    const keyActions = new Map<string, () => void>([
      ['Enter', () => activate(row)],
      [' ', () => activate(row)],
      ['ArrowDown', () => focusAt(1)],
      ['ArrowUp', () => focusAt(-1)],
      ['Home', () => focusRow(rows[0]?.id)],
      ['End', () => focusRow(rows[rows.length - 1]?.id)],
      [
        'ArrowRight',
        () => {
          if (!isOpenable) return;
          if (row.type === 'node' && !row.expanded) setOpen(row.id, true);
          else focusAt(1);
        }
      ],
      [
        'ArrowLeft',
        () => {
          if (isOpenable && row.type === 'node' && row.expanded) setOpen(row.id, false);
          else focusRow(row.parentId ?? undefined);
        }
      ]
    ]);

    const action = keyActions.get(e.key);
    if (!action) return;
    action();
    e.preventDefault();
  }

  return { focusedId, setFocusedId, activate, handleKeyDown };
}
