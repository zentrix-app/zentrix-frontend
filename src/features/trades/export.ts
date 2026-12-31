import type { AuthUser } from '@/lib/auth/types';
import type { CsvColumn } from '@/lib/csv';
import { ApiError } from '@/lib/services/api-error';
import { EXPORT_PAGE_SIZE, fetchAllPages } from '@/lib/services/fetch-all-pages';
import type { PaginatedResult } from '@/lib/services/service-types';
import { NO_ACCOUNT_PLACEHOLDER, REBATE_LABEL_KEY, TRADE_TYPE_CLAWBACK } from './constants';
import { formatDateTime } from '@/lib/format-date';
import {
  amountLabelKey,
  enrichTradesWithMembers,
  filterTrades,
  ownAmount,
  shareStateOf,
  toTradeListQuery,
  unsettledLabelKey
} from './ledger';
import { tradesService } from './service';
import {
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

/** The base amount of an agent beside the own share, and what a list of trades alone leaves out. */
function amountColumns(
  t: Translate,
  scope: TradeScope,
  ownShares: boolean,
  type: TradeTypeFilterEnum
): CsvColumn<TradeListItem>[] {
  const column = (
    label: string,
    amount: (row: TradeListItem) => number | undefined
  ): CsvColumn<TradeListItem> => ({
    header: `${t(label)} (USD)`,
    value: (row) => (unsettledLabelKey(row) ? '' : amount(row))
  });
  const base = column(REBATE_LABEL_KEY[scope], (row) => row.rebateUsd);
  if (!ownShares) return [base];
  return [
    ...(scope === TradeScope.OWN ? [] : [base]),
    // A row without the own share stays empty: the base is not the viewer's money
    column(amountLabelKey(scope, true), (row) => ownAmount(row, type)),
    ...(type === TradeTypeFilterEnum.TRADE
      ? [column('csvRecalled', (row) => row.mine?.recalled)]
      : [])
  ];
}

function statusLabelKey(row: TradeListItem): string {
  const state = shareStateOf(row);
  return unsettledLabelKey(row) ?? (state ? `shareState.${state}` : 'csvSettled');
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
      row.traderName ?? (row.traderTier === TradeMemberTierEnum.SELF ? t('tierSelf') : '')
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
    ...amountColumns(t, scope, ownShares, type),
    {
      header: t('csvStatus'),
      value: (row) => t(statusLabelKey(row))
    },
    {
      header: t('closedAt'),
      value: (row) => (row.closeTime ? formatDateTime(row.closeTime) : '')
    }
  ];
}
