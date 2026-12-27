export interface NodeDetailState {
  // Selected node this state was last synced with
  node: string;
  // Node whose dialog was asked for; may be set just before `node` catches up
  openedId: string | null;
}

/**
 * Drops the open request once the screen is wide or another node is selected, so rotating back or
 * browser Forward does not reopen the dialog. Returns the same object when nothing changed.
 */
export function syncNodeDetail(
  state: NodeDetailState,
  node: string,
  isStacked: boolean
): NodeDetailState {
  if (state.node === node && (isStacked || state.openedId === null)) return state;
  return { node, openedId: isStacked && state.openedId === node ? node : null };
}

export function isDetailOpen(state: NodeDetailState): boolean {
  return state.node !== '' && state.openedId === state.node;
}
