'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { TreeRow } from '../tree';
import { TreeLines } from './tree-lines';
import { RowCard, type TreeTotals } from './tree-row-card';

export type { TreeTotals };

export interface NetworkTreeRowProps {
  row: TreeRow;
  totals: TreeTotals;
  selected: boolean;
  tabbable: boolean;
  needle: string;
  onActivate: (row: TreeRow) => void;
  onToggle: (id: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>, row: TreeRow) => void;
  onFocusRow: (id: string) => void;
}

export function NetworkTreeRow({
  row,
  totals,
  selected,
  tabbable,
  needle,
  onActivate,
  onToggle,
  onKeyDown,
  onFocusRow
}: NetworkTreeRowProps) {
  const rowRef = React.useRef<HTMLDivElement>(null);
  const isOpenable = row.type === 'node' && row.expandable;

  return (
    <div
      ref={rowRef}
      role='treeitem'
      tabIndex={tabbable ? 0 : -1}
      aria-expanded={isOpenable ? row.expanded : undefined}
      aria-selected={selected}
      aria-level={row.depth + 1}
      data-row-id={row.id}
      onClick={() => onActivate(row)}
      onKeyDown={(e) => onKeyDown(e, row)}
      onFocus={() => onFocusRow(row.id)}
      className={cn('group/row relative select-none outline-none', row.depth > 0 && 'mt-0.5')}
      style={{ paddingLeft: `calc(var(--ti) * ${row.depth})` }}
    >
      <TreeLines row={row} selected={selected} />
      <RowCard row={row} totals={totals} selected={selected} needle={needle} onToggle={onToggle} />
    </div>
  );
}
