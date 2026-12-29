import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZAvatar, ZPill } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { MISSING_VALUE } from '../constants';
import { formatMetric, formatR1 } from '../format';
import { Chevron, Highlight, MatchedKey, Metric, cardBase, selectable } from './tree-widgets';
import type { CardCommonProps, NodeOfKind, TreeTotals } from './tree-row-card-types';

type PersonProps = Pick<CardCommonProps, 'needle' | 'selected'>;

export function AgentCard({
  node,
  needle,
  selected,
  chevron
}: PersonProps & Pick<CardCommonProps, 'chevron'> & { node: NodeOfKind<'agent'> }) {
  const t = useTranslations('network.tree');
  const { agent } = node;
  return (
    <div className={cn(cardBase, selectable(selected), 'min-h-[52px] py-2 pr-3')}>
      {chevron}
      <ZAvatar initials={agent.initials} tone={agent.tone} size='sm' />
      <span className='min-w-0 flex-1'>
        <span className='flex min-w-0 items-center gap-1.5'>
          <span
            className={cn('truncate text-[13px] font-semibold', selected && 'text-z-primary-text')}
          >
            <Highlight text={agent.name} needle={needle} />
          </span>
          <ZPill tone='pri' className='h-5 shrink-0 px-2 text-[11px]'>
            F1
          </ZPill>
          {agent.account !== MISSING_VALUE && (
            <span className='text-z-muted hidden shrink-0 font-mono text-[11px] @min-[560px]:inline'>
              <Highlight text={agent.account} needle={needle} />
            </span>
          )}
        </span>
        <MatchedKey node={node} needle={needle} />
      </span>
      <Metric
        value={String(node.totalDescendants)}
        label={t('traders')}
        className='hidden @min-[480px]:flex'
      />
      <Metric value={formatR1(agent.r1)} label={t('r1')} className='hidden @min-[400px]:flex' />
      <Metric value={formatMetric(agent.lots)} label={t('lot')} />
    </div>
  );
}

interface GroupCardProps {
  node: NodeOfKind<'group'>;
  totals: TreeTotals;
  expanded: boolean;
  onToggle: () => void;
}

export function GroupCard({ node, totals, expanded, onToggle }: GroupCardProps) {
  const t = useTranslations('network.tree');
  return (
    <div
      className={cn(
        cardBase,
        'border-z-warn/70 bg-z-warn-soft hover:bg-z-warn-soft min-h-[52px] border-dashed py-2 pr-3'
      )}
    >
      <Chevron expanded={expanded} onToggle={onToggle} className='text-z-warn-text' />
      <span className='text-z-warn inline-flex size-7 shrink-0 items-center justify-center'>
        <Icons.zLink size={16} />
      </span>
      <span className='min-w-0 flex-1'>
        <span className='block truncate text-[13px] font-semibold'>
          {t('groupTitle', { count: node.totalDescendants })}
        </span>
        <span className='text-z-text2 block truncate text-[11px]'>{t('groupMeta')}</span>
      </span>
      <Metric value={formatMetric(totals.unlinkedLots)} label={t('lot')} />
    </div>
  );
}

type TraderNode = NodeOfKind<'trader'> | NodeOfKind<'unlinked'> | NodeOfKind<'branchTrader'>;

function TraderMetrics({ node }: { node: TraderNode }) {
  const t = useTranslations('network.tree');
  if (node.kind === 'branchTrader') {
    return (
      <>
        <Metric value={formatMetric(node.trader.lots)} label={t('lot')} />
        <Metric
          value={formatMetric(node.trader.traderReceived)}
          label={t('traderReceives')}
          className='hidden w-[84px] @min-[480px]:flex'
        />
        <Metric
          value={formatMetric(node.trader.youKeep)}
          label={t('youKeep')}
          className='hidden w-[84px] @min-[400px]:flex'
        />
      </>
    );
  }
  return (
    <>
      <Metric
        value={formatMetric(node.kind === 'trader' ? node.trader.received : node.trader.youKeep)}
        label={node.kind === 'trader' ? t('traderReceives') : t('youKeep')}
        className='hidden w-[84px] @min-[400px]:flex'
      />
      <Metric value={formatMetric(node.trader.lots)} label={t('lot')} />
    </>
  );
}

export function TraderCard({ node, needle, selected }: PersonProps & { node: TraderNode }) {
  const t = useTranslations('network.tree');
  const { trader } = node;
  return (
    <div className={cn(cardBase, selectable(selected), 'min-h-11 py-1.5 pr-3')}>
      <ZAvatar
        initials={trader.initials}
        tone={trader.tone}
        size='sm'
        className='size-6 text-[10px]'
      />
      <span className='min-w-0 flex-1'>
        <span className='flex min-w-0 items-center gap-1.5'>
          <span
            className={cn(
              'truncate text-[13px]',
              selected ? 'text-z-primary-text font-semibold' : 'font-medium'
            )}
          >
            <Highlight text={trader.name} needle={needle} />
          </span>
          {trader.isNew && (
            <ZPill tone='info' className='h-5 shrink-0 px-2 text-[11px]'>
              {t('new')}
            </ZPill>
          )}
        </span>
        <MatchedKey node={node} needle={needle} />
      </span>
      <TraderMetrics node={node} />
    </div>
  );
}
