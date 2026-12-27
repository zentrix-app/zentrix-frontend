import { ROUTES } from '@/config/routes';
import type { DownlineTreeDto, TreeNodeDto } from '@/features/network/schema';
import {
  NO_ACCOUNT_PLACEHOLDER,
  TRADE_QUERY_KEYS,
  TRADE_TYPE_ALL,
  TRADE_TYPE_CLAWBACK,
  UNSETTLED_LABEL_KEY
} from './constants';
import {
  TradeMemberTierEnum,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradeListQueryFilters,
  type TradeMemberOption,
  type TradesLedgerFilters
} from './types';
import { NetworkRole } from '@/features/network/types';

export interface MemberDirectory {
  members: TradeMemberOption[];
  byId: ReadonlyMap<string, TradeMemberOption>;
  byAccount: ReadonlyMap<string, TradeMemberOption>;
  // The signed-in member; the tree does not always hold them
  viewerId?: string;
}

export interface EnrichedTradesResult {
  trades: TradeListItem[];
  members: TradeMemberOption[];
}

export const DEFAULT_FILTERS: TradesLedgerFilters = {
  traderId: '',
  agentId: '',
  account: '',
  type: TradeTypeFilterEnum.TRADE,
  query: ''
};

const TIER_SORT_ORDER: ReadonlyMap<TradeMemberTierEnum, number> = new Map([
  [TradeMemberTierEnum.F1, 1],
  [TradeMemberTierEnum.F2, 2],
  [TradeMemberTierEnum.UNLINKED, 3],
  [TradeMemberTierEnum.SELF, 4]
]);

const ROLE_TO_TIER: ReadonlyMap<string, TradeMemberTierEnum> = new Map([
  ['F1', TradeMemberTierEnum.F1],
  ['F2', TradeMemberTierEnum.F2]
]);

const VALID_TYPE_FILTERS: ReadonlyMap<string, TradeTypeFilterEnum> = new Map([
  // Links from before the list was net of recalls
  [TRADE_TYPE_ALL, TradeTypeFilterEnum.TRADE],
  [TradeTypeFilterEnum.TRADE, TradeTypeFilterEnum.TRADE],
  [TradeTypeFilterEnum.CLAWBACK, TradeTypeFilterEnum.CLAWBACK]
]);

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function parseTypeFilter(raw: string): TradeTypeFilterEnum | null {
  return VALID_TYPE_FILTERS.get(raw.trim().toUpperCase()) ?? null;
}

export function hasActiveTradesFilters(filters: TradesLedgerFilters): boolean {
  return (
    filters.type !== TradeTypeFilterEnum.TRADE ||
    [filters.traderId, filters.agentId, filters.account, filters.query.trim()].some(Boolean)
  );
}

/** Ledger filters as wallet-svc takes them; it refuses the whole request for a malformed id. */
export function toTradeListQuery(filters: TradesLedgerFilters): TradeListQueryFilters {
  const memberId = (id: string) => (UUID_PATTERN.test(id) ? id : undefined);
  return {
    type: filters.type,
    traderId: memberId(filters.traderId),
    agentId: memberId(filters.agentId),
    account: filters.account || undefined,
    search: filters.query.trim() || undefined
  };
}

function readParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? '';
  return value?.trim() ?? '';
}

function toMemberName(node: TreeNodeDto, fallbackTier: TradeMemberTierEnum): string {
  return (
    node.user_name?.trim() ||
    node.user_email?.trim() ||
    node.account_number?.trim() ||
    `${fallbackTier} #${node.id.slice(0, 6)}`
  );
}

export function buildMemberDirectory(
  tree: DownlineTreeDto | null,
  viewerId?: string
): MemberDirectory {
  const byId = new Map<string, TradeMemberOption>();
  const byAccount = new Map<string, TradeMemberOption>();
  if (!tree) return { members: [], byId, byAccount, viewerId };

  const downlines = tree.downlines ?? [];
  const agentNames = new Map<string, string>();
  for (const node of downlines) {
    if (node.role === NetworkRole.F1) {
      agentNames.set(node.id, toMemberName(node, TradeMemberTierEnum.F1));
    }
  }

  const registerNode = (node: TreeNodeDto, forcedTier?: TradeMemberTierEnum) => {
    const tier = forcedTier ?? ROLE_TO_TIER.get(node.role ?? '') ?? TradeMemberTierEnum.F2;
    const parentAgentId = node.parent_tenant_user_id?.trim() || undefined;
    const option: TradeMemberOption = {
      id: node.id,
      name: toMemberName(node, tier),
      tier,
      accountNumber: node.account_number?.trim() || undefined,
      parentAgentId,
      parentAgentName: parentAgentId ? agentNames.get(parentAgentId) : undefined
    };
    byId.set(option.id, option);
    if (option.accountNumber) {
      byAccount.set(option.accountNumber, option);
    }
  };

  for (const node of downlines) {
    registerNode(node, node.id === viewerId ? TradeMemberTierEnum.SELF : undefined);
  }
  for (const node of tree.unlinked ?? []) registerNode(node, TradeMemberTierEnum.UNLINKED);

  const members = Array.from(byId.values()).toSorted((a, b) => {
    const tierDiff = (TIER_SORT_ORDER.get(a.tier) ?? 99) - (TIER_SORT_ORDER.get(b.tier) ?? 99);
    return tierDiff !== 0 ? tierDiff : a.name.localeCompare(b.name);
  });

  return { members, byId, byAccount, viewerId };
}

export function enrichTradesWithMembers(
  trades: TradeListItem[],
  directory: MemberDirectory
): EnrichedTradesResult {
  const extraMembers = new Map<string, TradeMemberOption>();

  const enriched = trades.map((item) => {
    const accountKey =
      item.tradingAccountNumber && item.tradingAccountNumber !== NO_ACCOUNT_PLACEHOLDER
        ? item.tradingAccountNumber.trim()
        : '';
    const member =
      (item.traderId ? directory.byId.get(item.traderId) : undefined) ??
      (accountKey ? directory.byAccount.get(accountKey) : undefined);

    if (!member && item.traderId && item.traderId === directory.viewerId) {
      return { ...item, traderTier: TradeMemberTierEnum.SELF };
    }

    // An id without a name would put a bare UUID in the member filter
    if (!member && item.traderId && item.traderName && !extraMembers.has(item.traderId)) {
      extraMembers.set(item.traderId, {
        id: item.traderId,
        name: item.traderName,
        tier: item.traderTier ?? TradeMemberTierEnum.F2,
        accountNumber: accountKey || undefined,
        parentAgentId: item.agentId,
        parentAgentName: item.agentName
      });
    }

    if (!member) return item;

    return {
      ...item,
      traderId: item.traderId ?? member.id,
      traderName: item.traderName ?? member.name,
      traderTier: item.traderTier ?? member.tier,
      agentId: item.agentId ?? member.parentAgentId,
      agentName: item.agentName ?? member.parentAgentName
    };
  });

  return {
    trades: enriched,
    members: [...directory.members, ...extraMembers.values()]
  };
}

export function parseTradesLedgerFilters(
  raw?: Record<string, string | string[] | undefined>
): TradesLedgerFilters {
  if (!raw) return { ...DEFAULT_FILTERS };
  return {
    traderId: readParam(raw[TRADE_QUERY_KEYS.TRADER_ID]),
    agentId: readParam(raw[TRADE_QUERY_KEYS.AGENT_ID]),
    account: readParam(raw[TRADE_QUERY_KEYS.ACCOUNT]),
    type: parseTypeFilter(readParam(raw[TRADE_QUERY_KEYS.TYPE])) ?? DEFAULT_FILTERS.type,
    query: readParam(raw[TRADE_QUERY_KEYS.QUERY])
  };
}

export function buildTradesFilterSearchParams(filters: TradesLedgerFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.traderId) params.set(TRADE_QUERY_KEYS.TRADER_ID, filters.traderId);
  if (filters.agentId) params.set(TRADE_QUERY_KEYS.AGENT_ID, filters.agentId);
  if (filters.account) params.set(TRADE_QUERY_KEYS.ACCOUNT, filters.account);
  if (filters.type !== DEFAULT_FILTERS.type) params.set(TRADE_QUERY_KEYS.TYPE, filters.type);
  if (filters.query.trim()) params.set(TRADE_QUERY_KEYS.QUERY, filters.query.trim());
  return params;
}

export function tradesLedgerHref(filters: TradesLedgerFilters, page = 1): string {
  const params = buildTradesFilterSearchParams(filters);
  if (page > 1) params.set(TRADE_QUERY_KEYS.PAGE, String(page));
  const query = params.toString();
  return query ? `${ROUTES.DASHBOARD.TRADES}?${query}` : ROUTES.DASHBOARD.TRADES;
}

export function filterTrades(
  trades: TradeListItem[],
  filters: TradesLedgerFilters,
  memberById?: ReadonlyMap<string, TradeMemberOption>
): TradeListItem[] {
  const selectedMember = filters.traderId ? memberById?.get(filters.traderId) : undefined;
  const needle = filters.query.trim().toLowerCase();

  return trades.filter((item) => {
    // The server decides about `agentId`: it knows who the F1 was when the trade closed
    if (filters.traderId) {
      const matchesId = item.traderId === filters.traderId;
      const matchesMemberAccount =
        Boolean(selectedMember?.accountNumber) &&
        item.tradingAccountNumber === selectedMember?.accountNumber;
      if (!matchesId && !matchesMemberAccount) return false;
    }

    if (filters.account && item.tradingAccountNumber !== filters.account) {
      return false;
    }

    const wantsClawbacks = filters.type === TradeTypeFilterEnum.CLAWBACK;
    if (wantsClawbacks !== (item.type === TRADE_TYPE_CLAWBACK)) return false;

    if (!needle) return true;
    const haystack = [
      item.ticket,
      item.symbol,
      item.tradingAccountNumber,
      item.traderName ?? '',
      item.agentName ?? ''
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(needle);
  });
}

/** The viewer's amount as posted: their own share, or what an older backend sends. */
const postedAmount = ({ mine, rebateUsd }: TradeListItem) => mine?.amount ?? rebateUsd;

/** Before the split is posted, the viewer gets 0 that is not a real amount. */
export function unsettledLabelKey(item: TradeListItem) {
  const { status } = item;
  return postedAmount(item) === 0 ? UNSETTLED_LABEL_KEY.get(status.toUpperCase()) : undefined;
}

/** Without own shares the list keeps the amounts and labels of an older backend. */
export function hasOwnShares(trades: TradeListItem[]): boolean {
  return trades.every((item) => item.mine);
}
