import type * as React from 'react';
import type { HierarchyNode } from '../tree';

export interface TreeTotals {
  agents: number;
  traders: number;
  unlinkedKept: number | null;
}

export type NodeOfKind<K extends HierarchyNode['kind']> = Extract<HierarchyNode, { kind: K }>;

export interface CardCommonProps {
  needle: string;
  selected: boolean;
  chevron: React.ReactNode;
}
