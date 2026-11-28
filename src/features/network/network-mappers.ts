import {
  ACCOUNT_PREFIX,
  AGENT_REFERRAL_PREFIX,
  AVATAR_TONE_COUNT,
  BRANCH_TRADER_EMAIL_DOMAIN,
  DEFAULT_R1_RATE,
  DEFAULT_R2_RATE,
  FALLBACK_NETWORK_ROOT_INITIALS,
  FALLBACK_TRADER_ACCOUNT_ID,
  FALLBACK_TRADER_INITIALS,
  FALLBACK_UNLINKED_ACCOUNT_ID,
  F1_AVATAR_TONE,
  R1_PRESETS,
  SHORT_ID_LENGTH,
  TRADE_ID_PREFIX,
  TRADER_EMAIL_DOMAIN,
  TRADER_TONE_OFFSET,
  UNLINKED_AVATAR_TONE,
  UNLINKED_EMAIL_PREFIX
} from './constants';
import {
  agentEmailFallback,
  getInitials,
  getShortName,
  groupHistoryByChild,
  mapHistoryEntry,
  shortEmailId,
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
  r1: number;
  r2: number;
}

export interface NetworkOverviewInput {
  tree: DownlineTreeDto;
  history: AgreementHistoryItemDto[];
  /** Resolved R1/R2 per F1 id; missing ids fall back to the default rates. */
  ratesByAgent: ReadonlyMap<string, AgentRates>;
  /** ISO timestamp used when the backend omits creation dates. */
  now: string;
}

export const DEFAULT_AGENT_RATES: AgentRates = { r1: DEFAULT_R1_RATE, r2: DEFAULT_R2_RATE };

export function emptyNetworkOverview(): NetworkOverview {
  return {
    stats: { members: 1, f1Agents: 0, f2Traders: 0, unlinked: 0, monthLots: 0 },
    root: { initials: FALLBACK_NETWORK_ROOT_INITIALS, lots: 0, kept: 0 },
    agents: [],
    unlinked: [],
    r1Presets: [...R1_PRESETS],
    defaultAgentId: ''
  };
}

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
    email: node.user_email || `${shortEmailId(node.id)}@${TRADER_EMAIL_DOMAIN}`,
    account: node.account_number || `${ACCOUNT_PREFIX}${node.user_id || FALLBACK_TRADER_ACCOUNT_ID}`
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
    code:
      node.referral_code ||
      `${AGENT_REFERRAL_PREFIX}${node.id.slice(0, SHORT_ID_LENGTH).toUpperCase()}`,
    email: node.user_email || agentEmailFallback(node.id),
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
    email:
      node.user_email ||
      `${UNLINKED_EMAIL_PREFIX}${node.id.slice(0, SHORT_ID_LENGTH)}@${BRANCH_TRADER_EMAIL_DOMAIN}`,
    account:
      node.account_number || `${ACCOUNT_PREFIX}${node.user_id || FALLBACK_UNLINKED_ACCOUNT_ID}`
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
      ratesByAgent.get(node.id) ?? DEFAULT_AGENT_RATES,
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
