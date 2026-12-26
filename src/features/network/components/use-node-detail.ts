import * as React from 'react';
import { Z_GRID_COLUMNS_MIN_WIDTH } from '@/components/zentrix/primitives';
import { useIsBelow } from '@/hooks/use-is-below';

/**
 * Selection of a tree node plus its detail dialog. With one column the detail would sit below the
 * tree, off screen, so picking a node opens a dialog there instead.
 */
export function useNodeDetail(node: string, setNode: (id: string) => void) {
  const isStacked = useIsBelow(Z_GRID_COLUMNS_MIN_WIDTH);
  // Compared with `node`, so browser Back closes the dialog instead of swapping its content
  const [openedId, setOpenedId] = React.useState<string | null>(null);

  // Null means the selected node was picked again
  function select(id: string | null): void {
    if (isStacked) setOpenedId(id ?? node);
    if (id === null && isStacked) return;
    // Empty string keeps "nothing selected" distinct from the default node
    setNode(id ?? '');
  }

  return {
    isOpen: isStacked && node !== '' && openedId === node,
    select,
    close: () => setOpenedId(null)
  };
}
