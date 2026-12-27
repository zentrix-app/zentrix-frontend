import type { PersonaTier } from '@/lib/view-persona';

// Whose trades a group holds, seen from the viewer
export enum EarningsGroupKind {
  // Trades of F2 traders under an F1
  DOWNLINE = 'downline',
  // F0 viewer: trades an F1 placed
  AGENT_OWN = 'agent_own',
  // Trades the viewer placed
  OWN = 'own',
  // F0 viewer: nobody else had a share
  UNSPLIT = 'unsplit',
  OTHER = 'other'
}

/** Who got what of the trades that paid the viewer. */
export interface EarningsSum {
  total: number;
  branch: number;
  agent: number;
  trader: number;
  mine: number;
}

export interface EarningsGroup extends EarningsSum {
  kind: EarningsGroupKind;
}

export interface EarningsSummary {
  role: PersonaTier;
  // 0 = all time
  days: number;
  mine: { net: number; recalled: number; held: number; released: number };
  trades: number;
  lots: number;
  // Set for an F2 only
  perLot: number | null;
  // Null for an F2
  sum: EarningsSum | null;
  // `sum` by kind of trade; empty for an F2
  groups: EarningsGroup[];
}

export interface DealRate {
  rate: number;
}

// Rates that concern the viewer; null means no deal
export interface MyRates {
  role: PersonaTier;
  received: DealRate | null;
  given: DealRate | null;
  earns: boolean;
}
