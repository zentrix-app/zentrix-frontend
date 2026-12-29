import type { DownlineTreeDto, TreeNodeDto } from '@/features/network/schema';
import {
  NO_ACCOUNT_PLACEHOLDER,
  REBATE_LABEL_KEY,
  TRADE_TYPE_CLAWBACK,
  UNSETTLED_LABEL_KEY
} from './constants';
import { DEFAULT_DATE_RANGE, resolvePeriod } from './date-range';
import {
  TradeMemberTierEnum,
  TradeScope,
  TradeStatus,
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

export interface FilteredTradesSummary {
  count: number;
  totalLots: number;
  totalUsd: number;
}

export const DEFAULT_FILTERS: TradesLedgerFilters = {
  traderId: '',
  agentId: '',
  account: '',
  type: TradeTypeFilterEnum.ALL,
  query: '',
  range: DEFAULT_DATE_RANGE,
  from: '',
  to: ''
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

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function hasActiveTradesFilters(filters: TradesLedgerFilters): boolean {
  return (
    filters.type !== DEFAULT_FILTERS.type ||
    filters.range !== DEFAULT_DATE_RANGE ||
    [filters.traderId, filters.agentId, filters.account, filters.query.trim()].some(Boolean)
  );
}

/**
 * Ledger filters as wallet-svc takes them; it refuses the whole request for a malformed id.
 * `asOf` only cuts off later trades: it is a close time, which may lie days before today.
 */
export function toTradeListQuery(
  filters: TradesLedgerFilters,
  asOf?: string,
  now = new Date()
): TradeListQueryFilters {
  const memberId = (id: string) => (UUID_PATTERN.test(id) ? id : undefined);
  const snapshot = asOf ? new Date(asOf) : undefined;
  const { from, to } = resolvePeriod(filters, now);
  const end = to && snapshot ? (to < snapshot ? to : snapshot) : (to ?? snapshot);
  return {
    from: from?.toISOString(),
    to: end?.toISOString(),
    type: filters.type,
    traderId: memberId(filters.traderId),
    agentId: memberId(filters.agentId),
    account: filters.account || undefined,
    search: filters.query.trim() || undefined
  };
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

    if (filters.type === TradeTypeFilterEnum.CLAWBACK && item.type !== TRADE_TYPE_CLAWBACK) {
      return false;
    }
    if (filters.type === TradeTypeFilterEnum.TRADE && item.type === TRADE_TYPE_CLAWBACK) {
      return false;
    }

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

/** An F2's rebate is their own share already. */
export function amountLabelKey(scope: TradeScope, ownShares: boolean) {
  return ownShares && scope !== TradeScope.OWN ? 'own' : REBATE_LABEL_KEY[scope];
}

/**
 * The viewer's own share as posted where recalls are rows of their own, so a recall counts once;
 * net of recalls where only trades are listed.
 */
export function ownAmount({ mine }: TradeListItem, type: TradeTypeFilterEnum): number | undefined {
  return type === TradeTypeFilterEnum.TRADE ? mine?.net : mine?.amount;
}

/** What the amount column shows. */
export function listedAmount(
  item: TradeListItem,
  type: TradeTypeFilterEnum,
  ownShares: boolean
): number {
  return (ownShares ? ownAmount(item, type) : undefined) ?? item.rebateUsd;
}

/** Status of a trade the broker took the viewer's share back from; undefined for any other row. */
export function recallStatus({ mine }: TradeListItem) {
  if (!mine || mine.recalled === 0) return undefined;
  return mine.net === 0 ? TradeStatus.FULL_CLAWBACK : TradeStatus.PARTIAL_CLAWBACK;
}

export function summarizeFilteredTrades(
  trades: TradeListItem[],
  type: TradeTypeFilterEnum,
  ownShares: boolean
): FilteredTradesSummary {
  let totalLots = 0;
  let totalUsd = 0;
  for (const item of trades) {
    totalUsd += listedAmount(item, type, ownShares);
    // A clawback adds no volume of its own
    if (item.type !== TRADE_TYPE_CLAWBACK) totalLots += item.lots;
  }
  return { count: trades.length, totalLots, totalUsd };
}
