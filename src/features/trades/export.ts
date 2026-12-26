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
  TradeFetchStatus,
  TradeScope,
  type TradeListItem,
  type TradeListQueryFilters,
  type TradeMemberOption,
  type TradesLedgerFilters
} from './types';

const HTTP_UNAUTHORIZED = 401;
const HTTP_SERVER_ERROR = 500;

type Translate = (key: string) => string;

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
  const enriched = enrichTradesWithMembers(trades, { members, byId, byAccount });
  return filterTrades(enriched.trades, filters, byId);
}

/** Only an F0 gets the agent column; an F1 file must not name anybody above the traders. */
export function tradeExportColumns(
  t: Translate,
  scope: TradeScope
): ReadonlyArray<CsvColumn<TradeListItem>> {
  const trader: CsvColumn<TradeListItem> = {
    header: t('trader'),
    value: (row) => row.traderName ?? ''
  };
  const agent: CsvColumn<TradeListItem> = {
    header: t('csvAgent'),
    value: (row) => row.agentName ?? ''
  };
  return [
    { header: t('ticket'), value: (row) => row.ticket },
    {
      header: t('csvType'),
      value: (row) => t(row.type === TRADE_TYPE_CLAWBACK ? 'typeClawback' : 'typeTrade')
    },
    ...(scope === TradeScope.OWN ? [] : [trader]),
    ...(scope === TradeScope.EXCHANGE ? [agent] : []),
    { header: t('symbol'), value: (row) => row.symbol },
    {
      header: t('account'),
      value: (row) =>
        row.tradingAccountNumber === NO_ACCOUNT_PLACEHOLDER ? '' : row.tradingAccountNumber
    },
    { header: t('volume'), value: (row) => row.lots },
    {
      header: `${t(REBATE_LABEL_KEY[scope])} (USD)`,
      value: (row) => (unsettledLabelKey(row) ? '' : row.rebateUsd)
    },
    {
      header: t('csvStatus'),
      value: (row) => t(unsettledLabelKey(row) ?? 'csvSettled')
    },
    {
      header: t('closedAt'),
      value: (row) => (row.closeTime ? formatDateTime(row.closeTime) : '')
    }
  ];
}
