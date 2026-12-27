import * as React from 'react';
import { PersonaTier } from '@/lib/view-persona';
import type { DownlineCashflowNode } from './types';
import type { BranchTotals } from './use-branch-totals';

interface DealSimulationInput {
  tier: PersonaTier;
  branches: DownlineCashflowNode[];
  viewerR2Rate: number | null;
  totals: BranchTotals;
}

/** Null when the amount is unknown: no other figure can stand in for it. */
export function sumTotals(totals: BranchTotals): number | null {
  if (totals.size === 0) return null;
  let sum = 0;
  for (const total of totals.values()) sum += total;
  return sum;
}

/** What the viewer would have kept more or less of `total` at another rate; no deal counts as 0%. */
export function retainedDelta(total: number, currentRate: number | null, nextRate: number): number {
  return Math.round(total * ((currentRate ?? 0) - nextRate)) / 100 || 0;
}

/** What-if of another deal rate: R1 of the chosen branch for an F0, the one R2 for an F1. */
export function useDealSimulation({ tier, branches, viewerR2Rate, totals }: DealSimulationInput) {
  const isF0 = tier === PersonaTier.F0;
  const [selectedId, setSelectedId] = React.useState('');
  const branchById = React.useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  // Falls back to the first branch when the chosen one left the briefing
  const activeBranch: DownlineCashflowNode | undefined = branchById.get(selectedId) ?? branches[0];

  // Null when there is no deal yet
  const currentRate = isF0 ? (activeBranch?.r1Rate ?? null) : viewerR2Rate;
  const [simulatedRate, setSimulatedRate] = React.useState(currentRate ?? 0);

  React.useEffect(() => {
    setSimulatedRate(currentRate ?? 0);
  }, [currentRate, activeBranch?.id]);

  const total = isF0 ? (totals.get(activeBranch?.id ?? '') ?? null) : sumTotals(totals);

  return {
    isF0,
    activeBranch,
    selectBranch: setSelectedId,
    currentRate,
    simulatedRate,
    setSimulatedRate,
    total,
    retainedDeltaUsd: total === null ? null : retainedDelta(total, currentRate, simulatedRate)
  };
}

export type DealSimulation = ReturnType<typeof useDealSimulation>;
