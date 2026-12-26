import * as React from 'react';
import { PersonaTier } from '@/lib/view-persona';
import { SIMULATOR_DEFAULT_R1, SIMULATOR_DEFAULT_R2 } from './constants';
import type { DownlineCashflowNode } from './types';

interface DealSimulationInput {
  tier: PersonaTier;
  branches: DownlineCashflowNode[];
  viewerR2Rate: number | null;
}

/** What-if of another deal rate: R1 of the chosen branch for an F0, the one R2 for an F1. */
export function useDealSimulation({ tier, branches, viewerR2Rate }: DealSimulationInput) {
  const isF0 = tier === PersonaTier.F0;
  const [selectedId, setSelectedId] = React.useState('');
  const branchById = React.useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  // Falls back to the first branch when the chosen one left the briefing
  const activeBranch: DownlineCashflowNode | undefined = branchById.get(selectedId) ?? branches[0];

  const baselineRate = isF0
    ? (activeBranch?.r1Rate ?? SIMULATOR_DEFAULT_R1)
    : (viewerR2Rate ?? SIMULATOR_DEFAULT_R2);
  const [simulatedRate, setSimulatedRate] = React.useState(baselineRate);

  React.useEffect(() => {
    setSimulatedRate(baselineRate);
  }, [baselineRate, activeBranch?.id]);

  // Estimate gross pool from branch commission / baseline share so the What-If delta uses real flow
  const scopeCommission = isF0
    ? (activeBranch?.commissionUsd ?? 0)
    : branches.reduce((sum, b) => sum + b.commissionUsd, 0);
  const effectiveShare = Math.max(1, baselineRate) / 100;
  const estimatedGross = scopeCommission > 0 ? scopeCommission / effectiveShare : 0;
  const keptAt = (rate: number) => estimatedGross * ((100 - rate) / 100);

  return {
    isF0,
    activeBranch,
    selectBranch: setSelectedId,
    baselineRate,
    simulatedRate,
    setSimulatedRate,
    retainedDeltaUsd: Number((keptAt(simulatedRate) - keptAt(baselineRate)).toFixed(2))
  };
}

export type DealSimulation = ReturnType<typeof useDealSimulation>;
