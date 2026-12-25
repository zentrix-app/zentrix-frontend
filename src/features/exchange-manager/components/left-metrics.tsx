'use client';

import { memo, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Icons } from '@/components/icons';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils';
import { formatAmount } from '@/lib/format-number';
import { selectMembers } from '../affiliate-tree';
import { DEFAULT_QUERY_PERIOD, PLACEHOLDER_EMAIL } from '../constants';
import { useBrokerMetrics, useBrokerTree } from '../queries';
import { Tier } from '../types';
import { DescendantMembersList } from './descendant-members-list';
import { LeftMetricsSkeleton } from './left-metrics-skeleton';
import { ProfitShareInfo } from './profit-share-info';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';

interface LeftMetricsProps {
  tier: Tier;
  selectedNodeId?: string;
  selectedNodeLabel?: string;
  selectedExchangeId: string;
  onSelectNode?: (id: string | undefined, label: string | undefined) => void;
  referralCode: string | null;
}

const EMPTY_VALUE = '—';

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
  onSelectNode,
  referralCode
}: LeftMetricsProps) {
  const t = useTranslations('exchange.leftMetrics');
  const brokerSlug = selectedExchangeId || null;
  const { data, isLoading, isError } = useBrokerMetrics(
    brokerSlug,
    selectedNodeId,
    DEFAULT_QUERY_PERIOD
  );
  const { data: treeData } = useBrokerTree(brokerSlug);

  const activeNodeId = selectedNodeId || tier;
  const defaultNameKey = DEFAULT_NAME_KEYS.get(tier) ?? 'defaultF2';
  const displayName = selectedNodeLabel || t(defaultNameKey);
  const displayCode = referralCode || '';

  const { descendants, counts } = useMemo(
    () => selectMembers(treeData?.nodes, activeNodeId),
    [treeData, activeNodeId]
  );
  const activeNode = useMemo(
    () => treeData?.nodes.find((node) => node.id === activeNodeId),
    [treeData, activeNodeId]
  );

  if (isLoading) return <LeftMetricsSkeleton />;

  const stats = isError ? undefined : data?.stats;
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
              {displayName} ({tier})
            </h2>
            <span className='text-xs text-muted-foreground/80 font-mono block mt-0.5 truncate'>
              {PLACEHOLDER_EMAIL}
            </span>
          </div>
        </div>

        {displayCode && (
          <div className='flex items-center justify-between shrink-0'>
            <span>{t('uuid')}</span>
            <button
              type='button'
              onClick={() => {
                navigator.clipboard.writeText(displayCode);
                toast.success(t('copyRefCodeSuccess'));
              }}
              className={cn(
                TOUCH_TARGET,
                'flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-primary/5 hover:bg-primary/10 border border-primary/20 text-primary cursor-pointer active:scale-95 transition-all shadow-sm'
              )}
              title={t('copyRefCodeTitle')}
            >
              <span className='font-mono font-black text-xs uppercase tracking-wider leading-none'>
                {displayCode}
              </span>
              <Icons.copy className='size-3 shrink-0' />
            </button>
          </div>
        )}

        <div className='grid grid-cols-2 gap-4 relative z-10'>
          <div className='space-y-1'>
            <span className='text-[10px] text-muted-foreground/70 uppercase font-black tracking-wider block leading-tight'>
              {t('tradeVolume')}
            </span>
            <span className='text-[9px] text-muted-foreground/45 uppercase font-bold tracking-widest block leading-none'>
              {t('volumeSub')}
            </span>
            <h3 className='text-xl sm:text-2xl font-black font-mono text-foreground mt-2 tracking-tight'>
              {stats ? formatAmount(stats.volume) : EMPTY_VALUE}{' '}
              <span className='text-xs font-bold text-muted-foreground'>{t('volumeUnit')}</span>
            </h3>
          </div>

          <div className='space-y-1'>
            <span className='text-[10px] text-muted-foreground/70 uppercase font-black tracking-wider block leading-tight'>
              {t('actualProfit')}
            </span>
            <div className='h-[10px]' />
            <h3 className='text-xl sm:text-2xl font-black font-mono text-primary mt-2 tracking-tight'>
              {stats ? formatCurrency(stats.rebate) : EMPTY_VALUE}
            </h3>
          </div>
        </div>

        {isError && (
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
