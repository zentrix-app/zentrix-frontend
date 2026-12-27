'use client';

import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZCardHeader } from '@/components/zentrix/primitives';
import type { PersonaTier } from '@/lib/view-persona';
import type { DownlineCashflowNode } from '../types';
import { useBranchTotals } from '../use-branch-totals';
import { useDealSimulation } from '../use-deal-simulation';
import { DealBranchTable } from './deal-branch-table';
import { DealSimulationPanel } from './deal-simulation-panel';

interface DealMarginSimulatorProps {
  tier: PersonaTier;
  branches: DownlineCashflowNode[];
  viewerR2Rate: number | null;
  currency: string;
  onAskBranch: (branch: DownlineCashflowNode) => void;
}

/** What another rate would have changed. Shown only when there is somebody to share with. */
export function DealMarginSimulator({
  tier,
  branches,
  viewerR2Rate,
  currency,
  onAskBranch
}: DealMarginSimulatorProps) {
  const t = useTranslations('cashflowAgent.dealMargin');
  const totals = useBranchTotals(tier);
  const simulation = useDealSimulation({ tier, branches, viewerR2Rate, totals });
  const { isF0, activeBranch, selectBranch } = simulation;

  return (
    <ZCard span={12} aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-4'>
        <DealSimulationPanel
          simulation={simulation}
          currency={currency}
          onAskBranch={onAskBranch}
        />
        <DealBranchTable
          branches={branches}
          activeId={activeBranch?.id}
          isF0={isF0}
          currency={currency}
          onSelect={selectBranch}
        />
      </ZCardBody>
    </ZCard>
  );
}
