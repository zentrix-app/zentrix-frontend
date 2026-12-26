'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZGrid, zHiddenWhenStacked, zSpan } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { ViewPersona } from '@/lib/view-persona';
import { cn } from '@/lib/utils';
import type { BranchOverview, R2HistoryEntry } from '../types';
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
  persona?: ViewPersona;
}

function closeActive(history: R2HistoryEntry[], rate: number): R2HistoryEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const closed = history
    .map((entry) => (entry.to === null ? { ...entry, to: today } : entry))
    // Drop deals that were replaced on the same day they started
    .filter((entry) => entry.from !== today || entry.to !== today);
  return [{ rate, from: today, to: null }, ...closed];
}

export function BranchView({
  data: initialData,
  persona: _persona = ViewPersona.F1
}: BranchViewProps) {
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
    setHistory((prev) => closeActive(prev, rate));
  }

  return (
    <ZGrid>
      <BranchTradersCard
        root={data.root}
        traders={data.traders}
        total={data.stats.traders}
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
  );
}
