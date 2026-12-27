'use client';

import * as React from 'react';
import { ZGrid, zSpan } from '@/components/zentrix/primitives';
import { useAppUser } from '@/lib/auth';
import { cn } from '@/lib/utils';
import type { BranchOverview, R2HistoryEntry } from '../types';
import { useBranchOverview, useSetR2 } from '../queries';
import { BranchRatesCard, NoR1Warning } from './branch-rates-card';
import { BranchTradersCard } from './branch-traders-card';

interface BranchViewProps {
  // Server-loaded snapshot; the client query only refreshes it
  data: BranchOverview;
}

function closeActive(history: R2HistoryEntry[], rate: number): R2HistoryEntry[] {
  const today = new Date().toISOString().slice(0, 10);
  const closed = history
    .map((entry) => (entry.to === null ? { ...entry, to: today } : entry))
    // Drop deals that were replaced on the same day they started
    .filter((entry) => entry.from !== today || entry.to !== today);
  return [{ rate, from: today, to: null }, ...closed];
}

export function BranchView({ data: initialData }: BranchViewProps) {
  const { user } = useAppUser();

  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  const { data: remoteData } = useBranchOverview(tenantId, tenantUserId);
  const data = remoteData ?? initialData;

  const [r2, setR2] = React.useState(data.r2);
  const [history, setHistory] = React.useState(data.history);
  const setR2Mutation = useSetR2();

  // Server data wins after a refetch; null stays "no deal yet"
  React.useEffect(() => {
    setR2(data.r2);
    setHistory(data.history);
  }, [data.r2, data.history]);

  // Rejections propagate to DealRateForm, which shows the failure toast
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
    <>
      <NoR1Warning receivedRate={data.receivedRate} />
      <ZGrid>
        <BranchTradersCard traders={data.traders} />
        <div className={cn(zSpan(4), 'min-w-0 self-start')}>
          <BranchRatesCard
            receivedRate={data.receivedRate}
            rate={r2}
            draft={data.draftR2}
            presets={data.r2Presets}
            history={history}
            onSave={handleSaveR2}
          />
        </div>
      </ZGrid>
    </>
  );
}
