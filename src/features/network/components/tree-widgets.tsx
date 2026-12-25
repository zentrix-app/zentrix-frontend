'use client';

import * as React from 'react';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { matchRange, type HierarchyNode } from '../tree';
import { TOUCH_TARGET } from '@/lib/touch-target';

export interface HighlightProps {
  text: string;
  needle: string;
}

export function Highlight({ text, needle }: HighlightProps) {
  const value = text.normalize('NFC');
  const range = matchRange(value, needle);
  if (!range) return <>{value}</>;
  const [start, end] = range;
  return (
    <>
      {value.slice(0, start)}
      <mark className='bg-z-warn/30 rounded-[3px] text-inherit'>{value.slice(start, end)}</mark>
      {value.slice(end)}
    </>
  );
}

// When only an email / account / code matched, show it under the name
export function MatchedKey({ node, needle }: { node: HierarchyNode; needle: string }) {
  if (!needle || matchRange(node.name, needle)) return null;
  const key = node.keys.find((k) => matchRange(k, needle));
  if (!key) return null;
  return (
    <span className='text-z-muted block truncate text-[11px]'>
      <Highlight text={key} needle={needle} />
    </span>
  );
}

export interface MetricProps {
  value: string;
  label: string;
  className?: string;
}

export function Metric({ value, label, className }: MetricProps) {
  return (
    <span className={cn('flex w-[68px] shrink-0 flex-col items-end leading-[1.25]', className)}>
      <span className='num text-[13px] font-semibold'>{value}</span>
      <span className='text-z-muted text-[11px]'>{label}</span>
    </span>
  );
}

export interface ChevronProps {
  expanded: boolean;
  onToggle: () => void;
  className?: string;
}

// Mouse affordance only; keyboard users expand with the arrow keys
export function Chevron({ expanded, onToggle, className }: ChevronProps) {
  return (
    <span
      aria-hidden='true'
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={cn(
        TOUCH_TARGET,
        'inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-current/10',
        className
      )}
    >
      <Icons.chevronRight
        size={16}
        className={cn(
          'transition-transform duration-200 motion-reduce:transition-none',
          expanded && 'rotate-90'
        )}
      />
    </span>
  );
}

export const cardBase =
  'relative flex items-center gap-2.5 rounded-xl border pl-2 transition-colors group-focus-visible/row:outline-2 group-focus-visible/row:outline-offset-1 group-focus-visible/row:outline-z-primary';

export function selectable(selected: boolean): string {
  return selected ? 'border-z-primary bg-z-primary-soft' : 'border-transparent hover:bg-z-hover';
}
