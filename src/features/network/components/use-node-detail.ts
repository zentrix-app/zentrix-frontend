import * as React from 'react';
import { Z_GRID_COLUMNS_MIN_WIDTH } from '@/components/zentrix/primitives';
import { useIsBelow } from '@/hooks/use-is-below';
import { isDetailOpen, syncNodeDetail, type NodeDetailState } from './node-detail-state';

/**
 * Selection of a tree node plus its detail dialog. With one column the detail would sit below the
 * tree, off screen, so picking a node opens a dialog there instead.
 */
export function useNodeDetail(node: string, setNode: (id: string) => void) {
  const isStacked = useIsBelow(Z_GRID_COLUMNS_MIN_WIDTH);
  const [state, setState] = React.useState<NodeDetailState>({ node, openedId: null });

  // Adjusted during render, so a stale dialog never paints
  const synced = syncNodeDetail(state, node, isStacked);
  if (synced !== state) setState(synced);

  function setOpenedId(openedId: string | null): void {
    setState((prev) => ({ ...prev, openedId }));
  }

  // Null means the selected node was picked again
  function select(id: string | null): void {
    if (isStacked) setOpenedId(id ?? node);
    if (id === null && isStacked) return;
    // Empty string keeps "nothing selected" distinct from the default node
    setNode(id ?? '');
  }

  return {
    isStacked,
    isOpen: isDetailOpen(synced),
    select,
    close: () => setOpenedId(null)
  };
}
