import type { CsvColumn } from '@/lib/csv';
import { MISSING_VALUE } from './constants';
import { TreeTier, buildNodes, nodeMatches, normalizeQuery, type NetworkTreeNode } from './tree';
import type { BranchTrader, NetworkOverview } from './types';

type Translate = (key: string) => string;

export interface NetworkExportRow {
  // Null for a trader without an F1. An F1's amounts include their traders, who also have a row
  tier: TreeTier.F1 | TreeTier.F2 | null;
  name: string;
  email: string;
  account: string;
  agent: string;
  joinedAt: string;
  r1: number | null;
  r2: number | null;
  lots: number | null;
  paid: number | null;
  youKeep: number | null;
  agentKeeps: number | null;
  traderReceives: number | null;
}

const EMPTY_LABELS = { rootName: '', groupName: '' };
const known = (value: string): string => (value === MISSING_VALUE ? '' : value);

const BLANK_ROW = {
  account: '',
  agent: '',
  joinedAt: '',
  r1: null,
  r2: null,
  paid: null,
  youKeep: null,
  agentKeeps: null,
  traderReceives: null
};

function toNetworkRow(
  node: NetworkTreeNode,
  agentNames: ReadonlyMap<string, string>
): NetworkExportRow | null {
  if (node.kind === 'agent') {
    const { agent } = node;
    return {
      ...BLANK_ROW,
      tier: TreeTier.F1,
      name: agent.name,
      email: known(agent.email),
      joinedAt: known(agent.joinedAt),
      r1: agent.r1,
      r2: agent.r2,
      lots: agent.lots,
      paid: agent.branchPaid,
      youKeep: agent.youKeep,
      agentKeeps: agent.agentReceived,
      traderReceives: agent.flow?.trader ?? null
    };
  }
  if (node.kind !== 'trader' && node.kind !== 'unlinked') return null;
  const person = {
    ...BLANK_ROW,
    name: node.trader.name,
    email: known(node.trader.email),
    account: known(node.trader.account),
    lots: node.trader.lots
  };
  return node.kind === 'trader'
    ? {
        ...person,
        tier: TreeTier.F2,
        agent: agentNames.get(node.parentId ?? '') ?? '',
        paid: node.trader.flow?.total ?? null,
        youKeep: node.trader.flow?.mine ?? null,
        agentKeeps: node.trader.flow?.agent ?? null,
        traderReceives: node.trader.received
      }
    : { ...person, tier: null, paid: node.trader.youKeep, youKeep: node.trader.youKeep };
}

/** Everybody in the F0's network who matches the search, with or without an open branch. */
export function networkExportRows(data: NetworkOverview, query: string): NetworkExportRow[] {
  const needle = normalizeQuery(query);
  const agentNames = new Map(data.agents.map((agent) => [agent.id, agent.name]));
  return buildNodes(data, EMPTY_LABELS)
    .filter((node) => !needle || nodeMatches(node, needle))
    .flatMap((node) => toNetworkRow(node, agentNames) ?? []);
}

export function networkExportColumns(t: Translate): ReadonlyArray<CsvColumn<NetworkExportRow>> {
  return [
    { header: t('tier'), value: (row) => row.tier ?? t('unlinked') },
    { header: t('name'), value: (row) => row.name },
    { header: t('email'), value: (row) => row.email },
    { header: t('account'), value: (row) => row.account },
    { header: t('agent'), value: (row) => row.agent },
    { header: t('joinedAt'), value: (row) => row.joinedAt },
    { header: t('r1'), value: (row) => row.r1 },
    { header: t('r2'), value: (row) => row.r2 },
    { header: t('lots'), value: (row) => row.lots },
    { header: t('youKeep'), value: (row) => row.youKeep },
    { header: t('agentKeeps'), value: (row) => row.agentKeeps },
    { header: t('traderReceives'), value: (row) => row.traderReceives },
    { header: t('paid'), value: (row) => row.paid }
  ];
}

/** The F1's own line only: no column may hold the F0's share. */
export function branchExportColumns(t: Translate): ReadonlyArray<CsvColumn<BranchTrader>> {
  return [
    { header: t('name'), value: (row) => row.name },
    { header: t('email'), value: (row) => known(row.email) },
    { header: t('account'), value: (row) => known(row.account) },
    { header: t('lots'), value: (row) => row.lots },
    { header: t('youKeep'), value: (row) => row.youKeep },
    { header: t('toTrader'), value: (row) => row.traderReceived },
    { header: t('branchReceived'), value: (row) => row.branchReceived },
    { header: t('paid'), value: (row) => row.flow?.total ?? null }
  ];
}
