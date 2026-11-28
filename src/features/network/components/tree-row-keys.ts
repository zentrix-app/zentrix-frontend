import type { TreeRow } from '../tree';

export enum RowCommand {
  Activate = 'activate',
  FocusNext = 'focusNext',
  FocusPrevious = 'focusPrevious',
  FocusFirst = 'focusFirst',
  FocusLast = 'focusLast',
  FocusParent = 'focusParent',
  Expand = 'expand',
  Collapse = 'collapse',
  None = 'none'
}

const STATIC_KEY_COMMANDS = new Map<string, RowCommand>([
  ['Enter', RowCommand.Activate],
  [' ', RowCommand.Activate],
  ['ArrowDown', RowCommand.FocusNext],
  ['ArrowUp', RowCommand.FocusPrevious],
  ['Home', RowCommand.FocusFirst],
  ['End', RowCommand.FocusLast]
]);

const FOCUS_OFFSETS = new Map<RowCommand, number>([
  [RowCommand.FocusNext, 1],
  [RowCommand.FocusPrevious, -1]
]);

function resolveArrowRight(row: TreeRow): RowCommand {
  if (row.type !== 'node' || !row.expandable) return RowCommand.None;
  return row.expanded ? RowCommand.FocusNext : RowCommand.Expand;
}

function resolveArrowLeft(row: TreeRow): RowCommand {
  const isExpandedNode = row.type === 'node' && row.expandable && row.expanded;
  return isExpandedNode ? RowCommand.Collapse : RowCommand.FocusParent;
}

/** Maps a key press on a row to a command; undefined means the key is not handled. */
export function resolveRowCommand(key: string, row: TreeRow): RowCommand | undefined {
  if (key === 'ArrowRight') return resolveArrowRight(row);
  if (key === 'ArrowLeft') return resolveArrowLeft(row);
  return STATIC_KEY_COMMANDS.get(key);
}

/** The row id a focus command should move to, if any. */
export function resolveFocusTarget(
  command: RowCommand,
  rows: TreeRow[],
  row: TreeRow
): string | undefined {
  if (command === RowCommand.FocusFirst) return rows[0]?.id;
  if (command === RowCommand.FocusLast) return rows[rows.length - 1]?.id;
  if (command === RowCommand.FocusParent) return row.parentId ?? undefined;
  const offset = FOCUS_OFFSETS.get(command);
  if (offset === undefined) return undefined;
  const index = rows.findIndex((r) => r.id === row.id);
  return rows[index + offset]?.id;
}
