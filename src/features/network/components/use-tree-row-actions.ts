import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import type { Hierarchy, TreeRow } from '../tree';
import { activateRow, ROW_ID_ATTR } from './tree-row-activation';
import { resolveFocusTarget, resolveRowCommand, RowCommand } from './tree-row-keys';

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
  const { rows, listRef, setOpen } = args;
  const t = useTranslations('network');
  const [focusedId, setFocusedId] = React.useState<string | null>(null);

  function focusRow(id: string | undefined): void {
    if (!id) return;
    setFocusedId(id);
    listRef.current?.querySelector<HTMLElement>(`[${ROW_ID_ATTR}="${CSS.escape(id)}"]`)?.focus();
  }

  function activate(row: TreeRow): void {
    activateRow(row, {
      ...args,
      focusRow,
      remind: (count) => toast.success(t('unlinked.reminded', { count }))
    });
  }

  const commandRunners = new Map<RowCommand, (row: TreeRow) => void>([
    [RowCommand.Activate, activate],
    [RowCommand.Expand, (row) => setOpen(row.id, true)],
    [RowCommand.Collapse, (row) => setOpen(row.id, false)]
  ]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>, row: TreeRow): void {
    const command = resolveRowCommand(e.key, row);
    if (!command) return;
    const run = commandRunners.get(command);
    if (run) run(row);
    else focusRow(resolveFocusTarget(command, rows, row));
    e.preventDefault();
  }

  return { focusedId, setFocusedId, activate, handleKeyDown };
}
