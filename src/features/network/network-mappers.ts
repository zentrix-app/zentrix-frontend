import {
  AVATAR_TONE_COUNT,
  FALLBACK_NETWORK_ROOT_INITIALS,
  FALLBACK_TRADER_INITIALS,
  F1_AVATAR_TONE,
  R1_PRESETS,
  SHORT_ID_LENGTH,
  TRADE_ID_PREFIX,
  TRADER_TONE_OFFSET,
  UNLINKED_AVATAR_TONE
} from './constants';
import {
  getInitials,
  getShortName,
  groupHistoryByChild,
  mapHistoryEntry,
  orMissing,
  toIsoDate,
  withActiveDealFallback
} from './mappers';
import type { AgreementHistoryItemDto, DownlineTreeDto, TreeNodeDto } from './schema';
import {
  NetworkRole,
  type F1Agent,
  type NetworkAvatarTone,
  type NetworkOverview,
  type NetworkTrader,
  type UnlinkedTrader
} from './types';

export interface AgentRates {
  // Null when no deal exists yet ("no deal yet")
  r1: number | null;
  r2: number | null;
}

export interface NetworkOverviewInput {
  tree: DownlineTreeDto;
  history: AgreementHistoryItemDto[];
  /** Resolved R1/R2 per F1 id; missing ids have no deal yet. */
  ratesByAgent: ReadonlyMap<string, AgentRates>;
  /** ISO timestamp used when the backend omits creation dates. */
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

function mapTrader(node: TreeNodeDto, index: number): NetworkTrader {
  const name = node.user_name || `Trader ${index + 1}`;
  return {
    id: node.id,
    name,
    initials: getInitials(node.user_name || FALLBACK_TRADER_INITIALS),
    tone: (((index + TRADER_TONE_OFFSET) % AVATAR_TONE_COUNT) + 1) as NetworkAvatarTone,
    lots: Number(node.total_lots) || 0,
    received: Number(node.total_commission) || 0,
    isNew: false,
    tradeId: `${TRADE_ID_PREFIX}${node.id.slice(0, SHORT_ID_LENGTH)}`,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number)
  };
}

function mapAgent(
  node: TreeNodeDto,
  index: number,
  traderNodes: TreeNodeDto[],
  history: AgreementHistoryItemDto[],
  rates: AgentRates,
  now: string
): F1Agent {
  const traders = traderNodes.map(mapTrader);
  const name = node.user_name || `Agent F1 (${index + 1})`;
  const received = Number(node.total_commission) || 0;
  const createdAt = toIsoDate(node.created_at || now);
  return {
    id: node.id,
    name,
    shortName: getShortName(name),
    initials: getInitials(name),
    tone: F1_AVATAR_TONE,
    code: orMissing(node.referral_code),
    email: orMissing(node.user_email),
    joinedAt: createdAt,
    lots: Number(node.total_lots) || traders.reduce((sum, t) => sum + t.lots, 0),
    r1: rates.r1,
    draftR1: rates.r1,
    branchPaid: received,
    agentReceived: received,
    youKeep: 0,
    r2: rates.r2,
    traderCount: traders.length,
    traders,
    history: withActiveDealFallback(history.map(mapHistoryEntry), rates.r1, createdAt)
  };
}

function mapUnlinked(node: TreeNodeDto, index: number): UnlinkedTrader {
  const name = node.user_name || `Unlinked Trader ${index + 1}`;
  return {
    id: node.id,
    name,
    initials: getInitials(name),
    tone: UNLINKED_AVATAR_TONE,
    lots: 0,
    youKeep: 0,
    isNew: false,
    email: orMissing(node.user_email),
    account: orMissing(node.account_number)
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
  const historyByChild = groupHistoryByChild(history);

  const agents = f1Nodes.map((node, index) =>
    mapAgent(
      node,
      index,
      tradersByParent.get(node.id) ?? [],
      historyByChild.get(node.id) ?? [],
      ratesByAgent.get(node.id) ?? NO_DEAL_RATES,
      now
    )
  );
  const unlinked = (tree.unlinked ?? []).map(mapUnlinked);

  return {
    stats: {
      members: 1 + downlines.length + unlinked.length,
      f1Agents: f1Nodes.length,
      f2Traders: f2Nodes.length,
      unlinked: unlinked.length,
      monthLots: 0
    },
    root: {
      initials: getInitials(tree.viewer?.user_name || FALLBACK_NETWORK_ROOT_INITIALS),
      lots: 0,
      kept: 0
    },
    agents,
    unlinked,
    r1Presets: [...R1_PRESETS],
    defaultAgentId: agents[0]?.id || ''
  };
}
