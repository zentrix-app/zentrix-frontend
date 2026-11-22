'use client';

import * as React from 'react';
import { cn } from '@/lib/utils';
import type { LineSpec, TreeRow } from '../tree';
import { TREE_DIMENSIONS } from '../constants';

// Guide x for a level: indent per level (--ti) plus the chevron centre (18px), minus half the 2px line
export function guideLeft(level: number): string {
  return `calc(${TREE_DIMENSIONS.INDENT_CSS_VAR} * ${level} + ${TREE_DIMENSIONS.LINE_OFFSET_PX}px)`;
}

export function lineTone(dashed: boolean, active = false): string {
  if (active) return 'border-z-primary';
  return dashed ? 'border-dashed border-z-warn/60' : 'border-z-line2';
}

export interface TreeLinesProps {
  row: TreeRow;
  selected: boolean;
}

export function TreeLines({ row, selected }: TreeLinesProps) {
  const { depth, rails, elbow } = row;
  const stem = row.type === 'node' ? row.stem : null;
  return (
    <span aria-hidden='true' className='pointer-events-none absolute inset-0'>
      {rails.map((rail: LineSpec, level) =>
        rail.show ? (
          <span
            key={level}
            className={cn('absolute inset-y-0 w-0 border-l-2', lineTone(rail.dashed))}
            style={{ left: guideLeft(level) }}
          />
        ) : null
      )}
      {elbow && !elbow.last && (
        <span
          className={cn('absolute inset-y-0 w-0 border-l-2', lineTone(elbow.dashed))}
          style={{ left: guideLeft(depth - 1) }}
        />
      )}
      {elbow && (
        <span
          className={cn(
            'absolute top-0 h-1/2 rounded-bl-[8px] border-b-2 border-l-2',
            lineTone(elbow.dashed, selected)
          )}
          style={{
            left: guideLeft(depth - 1),
            width: `calc(${TREE_DIMENSIONS.INDENT_CSS_VAR} - ${TREE_DIMENSIONS.LINE_OFFSET_PX}px)`
          }}
        />
      )}
      {stem && (
        <span
          className={cn(
            'absolute top-[calc(50%+12px)] bottom-0 w-0 border-l-2',
            lineTone(stem.dashed)
          )}
          style={{ left: guideLeft(depth) }}
        />
      )}
    </span>
  );
}
