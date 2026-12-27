import type { AuthUser } from '@/lib/auth/types';
import type { CsvColumn } from '@/lib/csv';
import { ApiError } from '@/lib/services/api-error';
import { EXPORT_PAGE_SIZE, fetchAllPages } from '@/lib/services/fetch-all-pages';
import type { PaginatedResult } from '@/lib/services/service-types';
import { NO_ACCOUNT_PLACEHOLDER, REBATE_LABEL_KEY, TRADE_TYPE_CLAWBACK } from './constants';
import { formatDateTime } from '@/lib/format-date';
import {
  enrichTradesWithMembers,
  filterTrades,
  toTradeListQuery,
  unsettledLabelKey
} from './ledger';
import { tradesService } from './service';
import {
  ShareState,
  TradeFetchStatus,
  TradeMemberTierEnum,
  TradeScope,
  TradeTypeFilterEnum,
  type TradeListItem,
  type TradeListQueryFilters,
  type TradeMemberOption,
  type TradesLedgerFilters
} from './types';

const HTTP_UNAUTHORIZED = 401;
const HTTP_SERVER_ERROR = 500;

type Translate = (key: string) => string;

const STATE_LABEL_KEY: Record<ShareState, string> = {
  [ShareState.HELD]: 'stateHeld',
  [ShareState.RELEASED]: 'stateReleased',
  [ShareState.RECALLED]: 'stateRecalled',
  [ShareState.NONE]: 'stateNone'
};

async function loadPage(
  viewer: AuthUser,
  query: TradeListQueryFilters,
  page: number
): Promise<PaginatedResult<TradeListItem>> {
  const result = await tradesService.listTrades(viewer, EXPORT_PAGE_SIZE, undefined, {
    ...query,
    page,
    pageSize: EXPORT_PAGE_SIZE
  });
  if (result.status === TradeFetchStatus.OK && result.pagination) {
    return { data: result.trades, pagination: result.pagination };
  }
  const failure = result.status === TradeFetchStatus.ERROR ? result : null;
  throw new ApiError({
    message: failure?.message ?? 'Trades could not be loaded',
    statusCode:
      failure?.statusCode ??
      (result.status === TradeFetchStatus.UNAUTHORIZED ? HTTP_UNAUTHORIZED : HTTP_SERVER_ERROR)
  });
}

/** All pages of the viewer's own scope, narrowed by the same filters as the table. */
export async function loadTradesForExport(
  viewer: AuthUser,
  filters: TradesLedgerFilters,
  members: TradeMemberOption[],
  asOf?: string
): Promise<TradeListItem[]> {
  const query = toTradeListQuery(filters, asOf);
  const byId = new Map(members.map((member) => [member.id, member]));
  const byAccount = new Map(
    members.flatMap((member) => (member.accountNumber ? [[member.accountNumber, member]] : []))
  );
  const trades = await fetchAllPages(
    (page) => loadPage(viewer, query, page),
    (item) => `${item.type}-${item.ticket}`
  );
  const enriched = enrichTradesWithMembers(trades, {
    members,
    byId,
    byAccount,
    viewerId: viewer.tenantUserId
  });
  return filterTrades(enriched.trades, filters, byId);
}

function shareStateLabel(row: TradeListItem, t: Translate): string {
  const pending = unsettledLabelKey(row);
  if (pending) return t(pending);
  if (!row.mine) return '';
  if (row.type === TRADE_TYPE_CLAWBACK) return t('stateRecalled');
  return t(STATE_LABEL_KEY[row.mine.state]);
}

/**
 * What is left of the viewer's share and what was recalled of it: together their part of the
 * original amounts beside them. A file of recalls has the negative amounts only.
 */
function ownShareColumns(
  t: Translate,
  scope: TradeScope,
  type: TradeTypeFilterEnum
): CsvColumn<TradeListItem>[] {
  const recalled: CsvColumn<TradeListItem> = {
    header: `${t('csvRecalled')} (USD)`,
    value: (row) => row.mine?.recalled
  };
  const split: CsvColumn<TradeListItem>[] = [
    { header: `${t('rebateGross')} (USD)`, value: (row) => row.split?.total },
    { header: t('csvBranchRate'), value: (row) => row.split?.r1 },
    { header: `${t('rebateBranch')} (USD)`, value: (row) => row.split?.branch },
    { header: t('csvTraderRate'), value: (row) => row.split?.r2 },
    { header: `${t('csvTraderReceives')} (USD)`, value: (row) => row.split?.trader }
  ];
  return [
    {
      header: `${t('own')} (USD)`,
      value: (row) => (unsettledLabelKey(row) ? '' : row.mine?.net)
    },
    ...(type === TradeTypeFilterEnum.TRADE ? [recalled] : []),
    { header: t('csvStatus'), value: (row) => shareStateLabel(row, t) },
    ...(scope === TradeScope.OWN ? [] : split)
  ];
}

/** Only an F0 gets the agent column; an F1 file must not name anybody above the traders. */
export function tradeExportColumns(
  t: Translate,
  scope: TradeScope,
  ownShares: boolean,
  type: TradeTypeFilterEnum
): ReadonlyArray<CsvColumn<TradeListItem>> {
  const trader: CsvColumn<TradeListItem> = {
    header: t('trader'),
    value: (row) =>
      row.traderTier === TradeMemberTierEnum.SELF ? t('tierSelf') : (row.traderName ?? '')
  };
  const agent: CsvColumn<TradeListItem> = {
    header: t('csvAgent'),
    value: (row) => row.agentName ?? ''
  };
  return [
    { header: t('ticket'), value: (row) => row.ticket },
    ...(scope === TradeScope.OWN ? [] : [trader]),
    ...(scope === TradeScope.EXCHANGE ? [agent] : []),
    { header: t('symbol'), value: (row) => row.symbol },
    {
      header: t('account'),
      value: (row) =>
        row.tradingAccountNumber === NO_ACCOUNT_PLACEHOLDER ? '' : row.tradingAccountNumber
    },
    { header: t('volume'), value: (row) => row.lots },
    ...(ownShares
      ? ownShareColumns(t, scope, type)
      : [
          {
            header: `${t(REBATE_LABEL_KEY[scope])} (USD)`,
            value: (row: TradeListItem) => (unsettledLabelKey(row) ? '' : row.rebateUsd)
          },
          {
            header: t('csvStatus'),
            value: (row: TradeListItem) => t(unsettledLabelKey(row) ?? 'csvSettled')
          }
        ]),
    {
      header: t('closedAt'),
      value: (row) => (row.closeTime ? formatDateTime(row.closeTime) : '')
    }
  ];
}
