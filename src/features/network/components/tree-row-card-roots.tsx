import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { Highlight, cardBase } from './tree-widgets';
import type { CardCommonProps, NodeOfKind, TreeTotals } from './tree-row-card-types';

interface RootCardProps extends Pick<CardCommonProps, 'needle' | 'chevron'> {
  node: NodeOfKind<'root'>;
  totals: TreeTotals;
}

export function RootCard({ node, totals, needle, chevron }: RootCardProps) {
  const t = useTranslations('network.tree');
  return (
    <div
      className={cn(
        cardBase,
        'bg-z-primary text-z-on-primary min-h-14 rounded-2xl border-transparent py-2.5 pr-4'
      )}
    >
      {chevron}
      <span className='inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-black/16 text-[11px] font-bold'>
        {node.root.initials}
      </span>
      <span className='min-w-0 flex-1 truncate font-bold'>
        <Highlight text={node.name} needle={needle} />
      </span>
      <span className='num shrink-0 text-[12px] font-semibold opacity-85'>
        {t('rootSummary', { agents: totals.agents, traders: totals.traders })}
      </span>
    </div>
  );
}
