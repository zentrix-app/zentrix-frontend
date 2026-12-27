import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZAvatar, ZPill } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { formatMetric, formatR1 } from '../format';
import { NotSignedIn } from './not-signed-in';
import { Chevron, Highlight, MatchedKey, Metric, cardBase, selectable } from './tree-widgets';
import type { CardCommonProps, NodeOfKind, TreeTotals } from './tree-row-card-types';

// Always the last column and the only one phones show
function KeptMetric({ value }: { value: number | null }) {
  const t = useTranslations('network.tree');
  return (
    <Metric
      value={formatMetric(value)}
      label={t('youKeep')}
      className='text-z-primary-text w-[84px]'
    />
  );
}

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
        </span>
        {!agent.signedIn && <NotSignedIn />}
        <MatchedKey node={node} needle={needle} />
      </span>
      <Metric
        value={String(node.totalDescendants)}
        label={t('traders')}
        className='hidden @min-[640px]:flex'
      />
      <Metric
        value={formatR1(agent.r1)}
        label={t(agent.r1 === null ? 'noRate' : 'rateBase')}
        className='hidden w-[92px] @min-[400px]:flex'
      />
      <KeptMetric value={agent.youKeep} />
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
      <span className='min-w-0 flex-1 truncate text-[13px] font-semibold'>
        {t('groupTitle', { count: node.totalDescendants })}
      </span>
      <KeptMetric value={totals.unlinkedKept} />
    </div>
  );
}

type TraderNode = NodeOfKind<'trader'> | NodeOfKind<'unlinked'>;

function TraderMetrics({ node }: { node: TraderNode }) {
  const t = useTranslations('network.tree');
  const lots = formatMetric(node.trader.lots);
  // An older backend tells an F0 only what the trader received
  if (node.kind === 'trader' && !node.trader.flow) {
    return (
      <>
        <Metric
          value={formatMetric(node.trader.received)}
          label={t('traderReceives')}
          className='hidden w-[84px] @min-[400px]:flex'
        />
        <Metric value={lots} label={t('lot')} />
      </>
    );
  }
  return (
    <>
      <Metric value={lots} label={t('lot')} className='hidden @min-[480px]:flex' />
      <KeptMetric
        value={node.kind === 'trader' ? (node.trader.flow?.mine ?? null) : node.trader.youKeep}
      />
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
        {!trader.signedIn && <NotSignedIn />}
        <MatchedKey node={node} needle={needle} />
      </span>
      <TraderMetrics node={node} />
    </div>
  );
}
