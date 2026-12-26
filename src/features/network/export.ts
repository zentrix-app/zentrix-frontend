import type { CsvColumn } from '@/lib/csv';
import { MISSING_VALUE } from './constants';
import {
  TreeMode,
  TreeTier,
  buildNodes,
  nodeMatches,
  normalizeQuery,
  toBranchNode,
  type NetworkTreeNode
} from './tree';
import type { BranchOverview, BranchTrader, NetworkOverview } from './types';

type Translate = (key: string) => string;

export interface NetworkExportRow {
  // Null for a trader without an F1
  tier: TreeTier.F1 | TreeTier.F2 | null;
  name: string;
  email: string;
  // Referral code of an F1, trading account of a trader
  code: string;
  account: string;
  agent: string;
  joinedAt: string;
  r1: number | null;
  r2: number | null;
  lots: number | null;
  branchPaid: number | null;
  received: number | null;
  youKeep: number | null;
}

const EMPTY_LABELS = { rootName: '', groupName: '' };
const known = (value: string): string => (value === MISSING_VALUE ? '' : value);

const BLANK_ROW = {
  code: '',
  account: '',
  agent: '',
  joinedAt: '',
  r1: null,
  r2: null,
  branchPaid: null,
  received: null,
  youKeep: null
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
      code: known(agent.code),
      joinedAt: known(agent.joinedAt),
      r1: agent.r1,
      r2: agent.r2,
      lots: agent.lots,
      branchPaid: agent.branchPaid,
      received: agent.agentReceived,
      youKeep: agent.youKeep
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
        received: node.trader.received
      }
    : { ...person, tier: null, youKeep: node.trader.youKeep };
}

/** Everybody in the F0's network who matches the search, with or without an open branch. */
export function networkExportRows(data: NetworkOverview, query: string): NetworkExportRow[] {
  const needle = normalizeQuery(query);
  const agentNames = new Map(data.agents.map((agent) => [agent.id, agent.name]));
  return buildNodes({ mode: TreeMode.NETWORK, ...data }, EMPTY_LABELS)
    .filter((node) => !needle || nodeMatches(node, needle))
    .flatMap((node) => toNetworkRow(node, agentNames) ?? []);
}

export function networkExportColumns(t: Translate): ReadonlyArray<CsvColumn<NetworkExportRow>> {
  return [
    { header: t('tier'), value: (row) => row.tier ?? t('unlinked') },
    { header: t('name'), value: (row) => row.name },
    { header: t('email'), value: (row) => row.email },
    { header: t('code'), value: (row) => row.code },
    { header: t('account'), value: (row) => row.account },
    { header: t('agent'), value: (row) => row.agent },
    { header: t('joinedAt'), value: (row) => row.joinedAt },
    { header: t('r1'), value: (row) => row.r1 },
    { header: t('r2'), value: (row) => row.r2 },
    { header: t('lots'), value: (row) => row.lots },
    { header: t('branchPaid'), value: (row) => row.branchPaid },
    { header: t('received'), value: (row) => row.received },
    { header: t('youKeep'), value: (row) => row.youKeep }
  ];
}

export function branchExportRows(data: BranchOverview, query: string): BranchTrader[] {
  const needle = normalizeQuery(query);
  return data.traders.filter((trader) => !needle || nodeMatches(toBranchNode(trader), needle));
}

/** Only the F1's own branch: no column may say anything about the F0. */
export function branchExportColumns(t: Translate): ReadonlyArray<CsvColumn<BranchTrader>> {
  return [
    { header: t('name'), value: (row) => row.name },
    { header: t('email'), value: (row) => known(row.email) },
    { header: t('account'), value: (row) => known(row.account) },
    { header: t('lots'), value: (row) => row.lots },
    { header: t('branchReceived'), value: (row) => row.branchReceived },
    { header: t('received'), value: (row) => row.traderReceived },
    { header: t('youKeep'), value: (row) => row.youKeep }
  ];
}
