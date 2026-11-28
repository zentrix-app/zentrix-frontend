import { useTranslations } from 'next-intl';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { Highlight, cardBase } from './tree-widgets';
import type { CardCommonProps, NodeOfKind, TreeTotals } from './tree-row-card-types';

const ROOT_CARD_CLASS =
  'bg-z-primary text-z-on-primary min-h-14 rounded-2xl border-transparent py-2.5 pr-4';
const ROOT_AVATAR_CLASS =
  'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-black/16 text-[11px] font-bold';

interface RootCardProps extends Pick<CardCommonProps, 'needle' | 'chevron'> {
  node: NodeOfKind<'root'>;
  totals: TreeTotals;
}

export function RootCard({ node, totals, needle, chevron }: RootCardProps) {
  const t = useTranslations('network.tree');
  return (
    <div className={cn(cardBase, ROOT_CARD_CLASS)}>
      {chevron}
      <span className={ROOT_AVATAR_CLASS}>{node.root.initials}</span>
      <span className='min-w-0 flex-1 leading-[1.25]'>
        <span className='block truncate font-bold'>
          <Highlight text={node.name} needle={needle} />
        </span>
        <span className='num block truncate text-[11px] opacity-85'>
          {t('rootMeta', {
            lots: formatAmount(node.root.lots),
            kept: formatAmount(node.root.kept)
          })}
        </span>
      </span>
      <span className='num hidden shrink-0 text-[12px] font-semibold opacity-85 @min-[460px]:block'>
        {t('rootSummary', { agents: totals.agents, traders: totals.traders })}
      </span>
    </div>
  );
}

interface BranchRootCardProps extends Pick<CardCommonProps, 'needle' | 'chevron'> {
  node: NodeOfKind<'branchRoot'>;
  totals: TreeTotals;
}

export function BranchRootCard({ node, totals, needle, chevron }: BranchRootCardProps) {
  const tb = useTranslations('network.branch.tree');
  return (
    <div className={cn(cardBase, ROOT_CARD_CLASS)}>
      {chevron}
      <span className={ROOT_AVATAR_CLASS}>{node.root.initials}</span>
      <span className='min-w-0 flex-1 leading-[1.25]'>
        <span className='flex min-w-0 items-center gap-1.5'>
          <span className='truncate font-bold'>
            <Highlight text={node.name} needle={needle} />
          </span>
          <span className='shrink-0 rounded-md bg-black/16 px-1.5 font-mono text-[11px]'>
            {node.root.code}
          </span>
        </span>
        <span className='num block text-[11px] opacity-85'>
          {tb('rootMeta', {
            lots: formatAmount(node.root.lots),
            received: formatAmount(node.root.branchReceived),
            kept: formatAmount(node.root.youKeep)
          })}
        </span>
      </span>
      <span className='num hidden shrink-0 text-[12px] font-semibold opacity-85 @min-[560px]:block'>
        {tb('rootSummary', { count: totals.traders })}
      </span>
    </div>
  );
}
