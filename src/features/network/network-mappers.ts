import {
  AVATAR_TONE_COUNT,
  FALLBACK_NETWORK_ROOT_INITIALS,
  FALLBACK_TRADER_INITIALS,
  F1_AVATAR_TONE,
  MISSING_VALUE,
  R1_PRESETS,
  TRADER_TONE_OFFSET,
  UNLINKED_AVATAR_TONE
} from './constants';
import {
  byLotsDesc,
  getInitials,
  getShortName,
  groupHistoryByChild,
  isRecent,
  mapHistoryEntry,
  orMissing,
  sumMetrics,
  toIsoDate,
  toMetric,
  withActiveDealFallback
} from './mappers';
import type { OverviewDto } from './overview-schema';
import { mapFlow, toCents } from './split';
import type { AgreementHistoryItemDto, DownlineTreeDto, TreeNodeDto } from './schema';
import {
  NetworkRole,
  type F1Agent,
  type NetworkAvatarTone,
  type NetworkOverview,
  type NetworkPeriod,
  type NetworkTrader,
  type UnlinkedTrader
} from './types';

export interface AgentRates {
  // Null when no deal exists yet ("no deal yet")
  r1: number | null;
  r2: number | null;
  r1Since?: string | null;
}

export interface NetworkOverviewInput {
  tree: DownlineTreeDto;
  // Null when it could not be loaded
  history: AgreementHistoryItemDto[] | null;
  /** Resolved R1/R2 per F1 id; missing ids have no deal yet. */
  ratesByAgent: ReadonlyMap<string, AgentRates>;
  /** ISO timestamp that "new" is measured against. */
  now: string;
}

const NO_DEAL_RATES: AgentRates = { r1: null, r2: null };

function groupBy<T, K>(items: T[], keyOf: (item: T) => K | null | undefined): Map<K, T[]> {
  const groups = new Map<K, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    if (key == null) continue;
    const bucket = groups.get(key) ?? [];
    bucket.push(item);
    groups.set(key, bucket);
  }
  return groups;
}

function mapTrader(node: TreeNodeDto, index: number, now: string): NetworkTrader {
  const name = node.user_name || `Trader ${index + 1}`;
  const flow = mapFlow(node.flow, 'F0');
  return {
    id: node.id,
    name,
    initials: getInitials(node.user_name || FALLBACK_TRADER_INITIALS),
    tone: (((index + TRADER_TONE_OFFSET) % AVATAR_TONE_COUNT) + 1) as NetworkAvatarTone,
    lots: toMetric(node.total_lots),
    received: flow ? flow.trader : toMetric(node.total_commission),
    isNew: isRecent(node.linked_at, now),
    signedIn: node.signed_in !== false,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number)
  };
}

function mapAgent(
  node: TreeNodeDto,
  index: number,
  traderNodes: TreeNodeDto[],
  history: AgreementHistoryItemDto[] | null,
  rates: AgentRates,
  now: string
): F1Agent {
  const traders = traderNodes
    .map((trader, position) => mapTrader(trader, position, now))
    .toSorted(byLotsDesc);
  const name = node.user_name || `Agent F1 (${index + 1})`;
  const flow = mapFlow(node.flow, 'F0');
  const branchPaid = flow ? flow.total : toMetric(node.branch_rebate);
  const youKeep = flow ? flow.mine : toMetric(node.viewer_commission);
  return {
    id: node.id,
    name,
    shortName: getShortName(name),
    initials: getInitials(name),
    tone: F1_AVATAR_TONE,
    signedIn: node.signed_in !== false,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number),
    joinedAt: node.linked_at ? toIsoDate(node.linked_at) : MISSING_VALUE,
    // total_lots of an F1 already includes their traders
    lots: toMetric(node.total_lots),
    r1: rates.r1,
    draftR1: rates.r1,
    branchPaid,
    branchReceived: branchPaid === null || youKeep === null ? null : toCents(branchPaid - youKeep),
    agentReceived: flow ? flow.agent : toMetric(node.total_commission),
    youKeep,
    r2: rates.r2,
    traderCount: traders.length,
    traders,
    history:
      history && withActiveDealFallback(history.map(mapHistoryEntry), rates.r1, rates.r1Since)
  };
}

function mapUnlinked(node: TreeNodeDto, index: number, now: string): UnlinkedTrader {
  const name = node.user_name || `Unlinked Trader ${index + 1}`;
  return {
    id: node.id,
    name,
    initials: getInitials(name),
    tone: UNLINKED_AVATAR_TONE,
    lots: toMetric(node.total_lots),
    youKeep: toMetric(node.viewer_commission),
    isNew: isRecent(node.created_at, now),
    signedIn: node.signed_in !== false,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number)
  };
}

/** Figures the API did not send stay unknown. */
export function mapNetworkPeriod(overview: OverviewDto | null): NetworkPeriod {
  const metrics = overview?.metrics;
  const network = overview?.network;
  return {
    kept: toMetric(metrics?.actualProfit),
    keptChangePercent: toMetric(metrics?.actualProfitChangePercent),
    lots: toMetric(metrics?.totalVolume),
    lotsChangePercent: toMetric(metrics?.totalVolumeChangePercent),
    traders: toMetric(network?.traders),
    activeTraders: toMetric(network?.activeTraders),
    clawback: toMetric(network?.clawbackAmount)
  };
}

export function mapNetworkOverview({
  tree,
  history,
  ratesByAgent,
  now
}: NetworkOverviewInput): NetworkOverview {
  const downlines = tree.downlines ?? [];
  const byRole = groupBy(downlines, (node) => node.role);
  const f1Nodes = byRole.get(NetworkRole.F1) ?? [];
  const f2Nodes = byRole.get(NetworkRole.F2) ?? [];
  const tradersByParent = groupBy(f2Nodes, (node) => node.parent_tenant_user_id);
  const historyByChild = history && groupHistoryByChild(history);

  const agents = f1Nodes.map((node, index) =>
    mapAgent(
      node,
      index,
      tradersByParent.get(node.id) ?? [],
      historyByChild && (historyByChild.get(node.id) ?? []),
      ratesByAgent.get(node.id) ?? NO_DEAL_RATES,
      now
    )
  );
  const unlinked = (tree.unlinked ?? [])
    .map((node, index) => mapUnlinked(node, index, now))
    .toSorted(byLotsDesc);
  const totalLots = sumMetrics([
    toMetric(tree.viewer?.total_lots),
    ...agents.map((agent) => agent.lots),
    ...unlinked.map((trader) => trader.lots)
  ]);

  return {
    root: {
      initials: getInitials(tree.viewer?.user_name || FALLBACK_NETWORK_ROOT_INITIALS),
      lots: totalLots,
      kept: toMetric(tree.viewer?.total_commission)
    },
    agents,
    unlinked,
    r1Presets: [...R1_PRESETS],
    defaultAgentId: agents[0]?.id || ''
  };
}
