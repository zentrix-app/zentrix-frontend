import type { TreeRow } from '../tree';
import { MoreCard, RemindCard } from './tree-row-card-pager';
import { AgentCard, GroupCard, TraderCard } from './tree-row-card-people';
import { BranchRootCard, RootCard } from './tree-row-card-roots';
import type { TreeTotals } from './tree-row-card-types';
import { Chevron } from './tree-widgets';

export type { TreeTotals } from './tree-row-card-types';

export interface RowCardProps {
  row: TreeRow;
  totals: TreeTotals;
  selected: boolean;
  needle: string;
  onToggle: (id: string) => void;
}

export function RowCard({ row, totals, selected, needle, onToggle }: RowCardProps) {
  if (row.type === 'more') return <MoreCard row={row} />;
  if (row.type === 'remind') return <RemindCard row={row} />;

  const { node, expandable, expanded } = row;
  const toggle = () => onToggle(node.id);
  const chevron = expandable ? (
    <Chevron expanded={expanded} onToggle={toggle} />
  ) : (
    <span aria-hidden='true' className='size-5 shrink-0' />
  );

  switch (node.kind) {
    case 'root':
      return <RootCard node={node} totals={totals} needle={needle} chevron={chevron} />;
    case 'branchRoot':
      return <BranchRootCard node={node} totals={totals} needle={needle} chevron={chevron} />;
    case 'agent':
      return <AgentCard node={node} needle={needle} selected={selected} chevron={chevron} />;
    case 'group':
      return <GroupCard node={node} totals={totals} expanded={expanded} onToggle={toggle} />;
    case 'trader':
    case 'unlinked':
    case 'branchTrader':
      return <TraderCard node={node} needle={needle} selected={selected} />;
  }
}
