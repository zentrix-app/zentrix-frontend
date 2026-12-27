'use client';

import { memo, useMemo } from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { Card } from '@/components/ui/card';
import { selectMembers } from '../affiliate-tree';
import { DEFAULT_QUERY_PERIOD, PLACEHOLDER_EMAIL } from '../constants';
import { formatLots, formatRebate } from '../format';
import { useBrokerMetrics, useBrokerTree } from '../queries';
import { Tier } from '../types';
import { DescendantMembersList } from './descendant-members-list';
import { LeftMetricsSkeleton } from './left-metrics-skeleton';
import { ProfitShareInfo } from './profit-share-info';

interface LeftMetricsProps {
  tier: Tier;
  selectedNodeId?: string;
  selectedNodeLabel?: string;
  selectedExchangeId: string;
  onSelectNode?: (id: string | undefined, label: string | undefined) => void;
}

const DEFAULT_NAME_KEYS: ReadonlyMap<Tier, 'defaultF0' | 'defaultF1' | 'defaultF2'> = new Map([
  [Tier.F0, 'defaultF0'],
  [Tier.F1, 'defaultF1'],
  [Tier.F2, 'defaultF2']
]);

export const LeftMetrics = memo(function LeftMetrics({
  tier,
  selectedNodeId,
  selectedNodeLabel,
  selectedExchangeId,
  onSelectNode
}: LeftMetricsProps) {
  const t = useTranslations('exchange.leftMetrics');
  const brokerSlug = selectedExchangeId || null;
  const { data: treeData } = useBrokerTree(brokerSlug);
  // The tree lists the viewer first
  const isViewer = !selectedNodeId || selectedNodeId === treeData?.nodes[0]?.id;
  // These metrics are the viewer's own, whoever is selected
  const { data, isLoading, isError } = useBrokerMetrics(
    brokerSlug,
    undefined,
    DEFAULT_QUERY_PERIOD,
    isViewer
  );

  const activeNodeId = selectedNodeId || tier;
  const defaultNameKey = DEFAULT_NAME_KEYS.get(tier) ?? 'defaultF2';

  const { descendants, counts } = useMemo(
    () => selectMembers(treeData?.nodes, activeNodeId),
    [treeData, activeNodeId]
  );
  const activeNode = useMemo(
    () => treeData?.nodes.find((node) => node.id === activeNodeId),
    [treeData, activeNodeId]
  );

  const displayName = activeNode?.label || selectedNodeLabel || t(defaultNameKey);
  const displayTier = activeNode?.type ?? (isViewer ? tier : null);

  if (isLoading) return <LeftMetricsSkeleton />;

  const stats = isError ? undefined : data?.stats;
  const volume = isViewer ? stats?.volume : activeNode?.volume;
  const kept = isViewer ? stats?.rebate : activeNode?.viewerKeeps;
  const isF0ViewingAgent =
    tier === Tier.F0 && (activeNode?.tier === Tier.F1 || activeNodeId.startsWith(Tier.F1));

  return (
    <div className='w-full animate-in fade-in duration-300 select-none'>
      <Card className='relative overflow-hidden rounded-2xl border border-border/50 bg-card/40 p-6 shadow-xl backdrop-blur-md group'>
        <div className='absolute top-0 right-0 p-6 opacity-5 group-hover:scale-105 transition-all duration-500 pointer-events-none z-0'>
          <Icons.dashboard className='size-24 rotate-12 text-primary' />
        </div>

        <div className='space-y-1.5 select-text relative z-10 flex items-start justify-between'>
          <div className='space-y-1 min-w-0 flex-1 pr-4'>
            <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-widest block'>
              {t('overviewFrontline', { tier })}
            </span>
            <h2 className='text-xl sm:text-2xl font-black text-foreground tracking-tight truncate'>
              {displayName}
              {displayTier && ` (${displayTier})`}
            </h2>
            <span className='text-xs text-muted-foreground/80 font-mono block mt-0.5 truncate'>
              {PLACEHOLDER_EMAIL}
            </span>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-4 relative z-10'>
          <div className='space-y-1'>
            <span className='text-[10px] text-muted-foreground/70 uppercase font-black tracking-wider block leading-tight'>
              {t('tradeVolume')}
            </span>
            <span className='text-[9px] text-muted-foreground/45 uppercase font-bold tracking-widest block leading-none'>
              {t(isViewer ? 'volumeSub' : 'allTime')}
            </span>
            <h3 className='text-xl sm:text-2xl font-black font-mono text-foreground mt-2 tracking-tight'>
              {formatLots(volume ?? null)}{' '}
              <span className='text-xs font-bold text-muted-foreground'>{t('volumeUnit')}</span>
            </h3>
          </div>

          <div className='space-y-1'>
            <span className='text-[10px] text-muted-foreground/70 uppercase font-black tracking-wider block leading-tight'>
              {isViewer ? t('actualProfit') : t('keptFrom', { name: displayName })}
            </span>
            <span className='text-[9px] text-muted-foreground/45 uppercase font-bold tracking-widest block leading-none'>
              {isViewer ? t('profitSub', { days: data?.chart.length ?? 0 }) : t('allTime')}
            </span>
            <h3 className='text-xl sm:text-2xl font-black font-mono text-primary mt-2 tracking-tight'>
              {formatRebate(kept ?? null)}
            </h3>
          </div>
        </div>

        {isViewer && isError && (
          <p role='alert' className='relative z-10 mt-3 text-xs font-semibold text-destructive'>
            {t('loadError')}
          </p>
        )}

        {isF0ViewingAgent && <ProfitShareInfo share={activeNode?.rebateRate} />}

        {tier !== Tier.F2 && descendants.length > 0 && (
          <DescendantMembersList
            members={descendants}
            counts={counts}
            activeNodeId={activeNodeId}
            onSelectNode={onSelectNode}
          />
        )}
      </Card>
    </div>
  );
});
