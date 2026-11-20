'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZCard, ZCardBody, ZGrid, zSpan } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { BranchOverview, R2HistoryEntry } from '../api/types';
import { useNetworkParams } from '../hooks/use-network-params';
import { BranchReferralCard } from './branch-referral-card';
import { BranchSelectedCard } from './branch-selected-card';
import { BranchTradersCard } from './branch-traders-card';
import { R1History } from './r1-history';
import { R2DealPanel } from './r2-deal-panel';

interface BranchViewProps {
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

export function BranchView({ data }: BranchViewProps) {
  const t = useTranslations('network.branch');
  const [r2, setR2] = React.useState(data.r2);
  const [history, setHistory] = React.useState(data.history);
  // Nothing is selected by default; ids outside this branch are ignored
  const [{ node }, setParams] = useNetworkParams('');

  const traderMap = React.useMemo(() => {
    return new Map(data.traders.map((tr) => [tr.id, tr]));
  }, [data.traders]);

  const selected = traderMap.get(node);

  function handleSelect(id: string | null): void {
    void setParams({ node: id ?? '' });
  }

  function handleSaveR2(rate: number): void {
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
        onSelect={handleSelect}
      />
      <div className={cn(zSpan(4), 'flex min-w-0 flex-col gap-5 self-start')}>
        {selected && (
          <MotionSwap swapKey={selected.id}>
            <BranchSelectedCard trader={selected} onClose={() => handleSelect(null)} />
          </MotionSwap>
        )}
        <ZCard aria-label={t('r2.label')}>
          <ZCardBody className='gap-[18px] p-6'>
            <R2DealPanel
              rate={r2}
              draft={data.draftR2}
              presets={data.r2Presets}
              traderCount={data.stats.traders}
              onSave={handleSaveR2}
            />
          </ZCardBody>
        </ZCard>
        <ZCard aria-label={t('history.title')}>
          <ZCardBody className='p-6'>
            <R1History entries={history} title={t('history.title')} />
          </ZCardBody>
        </ZCard>
        <BranchReferralCard referral={data.referral} />
      </div>
    </ZGrid>
  );
}
