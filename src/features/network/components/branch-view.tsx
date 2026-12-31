'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZGrid, zHiddenWhenStacked, zSpan } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { dayKeyOf } from '@/features/trades/date-range';
import { RateGapNotice } from '@/features/home/components/rate-gap-notice';
import { RateGap, type BranchOverview, type R2HistoryEntry } from '../types';
import { useNetworkParams } from '../hooks';
import { useBranchOverview, useSetR2 } from '../queries';
import { BranchR2Card } from './branch-r2-card';
import { BranchSelectedCard } from './branch-selected-card';
import { BranchTradersCard } from './branch-traders-card';
import { NodeDetailDialog } from './node-detail-dialog';
import { useNodeDetail } from './use-node-detail';

interface BranchViewProps {
  // Server-loaded snapshot; the client query only refreshes it
  data: BranchOverview;
  // The branch has no share of the broker's payment yet
  hasNoR1?: boolean;
}

function closeActive(history: R2HistoryEntry[], rate: number): R2HistoryEntry[] {
  const today = dayKeyOf(new Date());
  const closed = history
    .map((entry) => (entry.to === null ? { ...entry, to: today } : entry))
    // Drop deals that were replaced on the same day they started
    .filter((entry) => entry.from !== today || entry.to !== today);
  return [{ rate, from: today, to: null }, ...closed];
}

export function BranchView({ data: initialData, hasNoR1 = false }: BranchViewProps) {
  const t = useTranslations('network.branch.selected');
  const { user } = useAppUser();

  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  const { data: remoteData } = useBranchOverview(tenantId, tenantUserId);
  const data = remoteData ?? initialData;

  const [r2, setR2] = React.useState(data.r2);
  const [history, setHistory] = React.useState(data.history);
  // Nothing is selected by default; ids outside this branch are ignored
  const [{ node }, setParams] = useNetworkParams('');
  const setR2Mutation = useSetR2();

  // Server data wins after a refetch; null stays "no deal yet"
  React.useEffect(() => {
    setR2(data.r2);
    setHistory(data.history);
  }, [data.r2, data.history]);

  const traderMap = React.useMemo(() => {
    return new Map(data.traders.map((tr) => [tr.id, tr]));
  }, [data.traders]);

  const selected = traderMap.get(node);
  const detail = useNodeDetail(node, (id) => void setParams({ node: id }));

  // Rejections propagate to R2DealPanel, which shows the failure toast
  async function handleSaveR2(rate: number): Promise<void> {
    if (!tenantId || !tenantUserId) throw new Error('Missing tenant scope');
    await setR2Mutation.mutateAsync({
      tenantId,
      f1TenantUserId: tenantUserId,
      rate: rate.toFixed(2)
    });
    setR2(rate);
    setHistory((prev) => prev && closeActive(prev, rate));
  }

  // From the live rate, so saving one removes the warning
  const rateGaps = [...(hasNoR1 ? [RateGap.NO_R1] : []), ...(r2 === null ? [RateGap.NO_R2] : [])];

  return (
    <>
      <RateGapNotice gaps={rateGaps} />
      <ZGrid>
        <BranchTradersCard
          root={data.root}
          traders={data.traders}
          selectedId={node}
          onSelect={detail.select}
        />
        <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5 self-start max-[700px]:gap-3')}>
          <BranchR2Card
            rate={r2}
            draft={data.draftR2}
            presets={data.r2Presets}
            traderCount={data.stats.traders}
            history={history}
            onSave={handleSaveR2}
          />
          {selected && (
            <MotionSwap swapKey={selected.id} className={zHiddenWhenStacked}>
              <BranchSelectedCard trader={selected} onClose={() => detail.select(null)} />
            </MotionSwap>
          )}
        </div>
        {selected && (
          <NodeDetailDialog title={t('title')} open={detail.isOpen} onClose={detail.close}>
            <BranchSelectedCard trader={selected} />
          </NodeDetailDialog>
        )}
      </ZGrid>
    </>
  );
}
