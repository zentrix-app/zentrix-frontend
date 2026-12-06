import { ROUTES } from '@/config/routes';
import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import type { TradeListItem } from '@/features/trades/types';
import type { DownlineTreeDto } from '@/features/network/schema';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import {
  CHURN_DROP_WARN_PERCENT,
  DAYS_IN_MONTH,
  DAYS_IN_WEEK,
  MS_PER_DAY,
  PERIOD_DAYS_MAP,
  TOP_CHURN_SIGNALS_LIMIT,
  TOP_OFFENDERS_LIMIT,
  TOP_SYMBOLS_LIMIT
} from './constants';
import { CashflowPeriod, ChurnSignalType } from './enums';
import type {
  ChurnSignalItem,
  ClawbackAnalysis,
  DownlineCashflowNode,
  SymbolMixItem
} from './types';

function isClawbackTrade(trade: TradeListItem): boolean {
  const typeUpper = (trade.type ?? '').toUpperCase();
  const statusUpper = (trade.status ?? '').toUpperCase();
  return (
    typeUpper.includes(TRADE_TYPE_CLAWBACK) ||
    statusUpper.includes(TRADE_TYPE_CLAWBACK) ||
    trade.rebateUsd < 0
  );
}

function buildTradesHref(params: Record<string, string>): string {
  const query = new URLSearchParams(params).toString();
  return query ? `${ROUTES.DASHBOARD.TRADES}?${query}` : ROUTES.DASHBOARD.TRADES;
}

export function analyzeClawbacks(trades: TradeListItem[], tier: PersonaTier): ClawbackAnalysis {
  let grossUsd = 0;
  let totalLossUsd = 0;
  let affectedTradesCount = 0;

  const symbolMap = new Map<
    string,
    { grossUsd: number; clawbackUsd: number; clawbackCount: number }
  >();
  const offenderMap = new Map<
    string,
    { id: string; name: string; branchName?: string; clawbackUsd: number; clawbackCount: number }
  >();

  for (const trade of trades) {
    const symbol = (trade.symbol || 'OTHER').toUpperCase();
    const symEntry = symbolMap.get(symbol) ?? { grossUsd: 0, clawbackUsd: 0, clawbackCount: 0 };

    if (isClawbackTrade(trade)) {
      const loss = Math.abs(trade.rebateUsd);
      totalLossUsd += loss;
      affectedTradesCount += 1;
      symEntry.clawbackUsd += loss;
      symEntry.clawbackCount += 1;

      if (tier !== PersonaTierEnum.F2) {
        const offenderId =
          (tier === PersonaTierEnum.F0 ? trade.agentId || trade.traderId : trade.traderId) ||
          trade.tradingAccountNumber ||
          symbol;
        const offenderName =
          (tier === PersonaTierEnum.F0 ? trade.agentName || trade.traderName : trade.traderName) ||
          offenderId;
        const existing = offenderMap.get(offenderId) ?? {
          id: offenderId,
          name: offenderName,
          branchName: trade.agentName,
          clawbackUsd: 0,
          clawbackCount: 0
        };
        existing.clawbackUsd += loss;
        existing.clawbackCount += 1;
        offenderMap.set(offenderId, existing);
      }
    } else if (trade.rebateUsd > 0) {
      grossUsd += trade.rebateUsd;
      symEntry.grossUsd += trade.rebateUsd;
    }

    symbolMap.set(symbol, symEntry);
  }

  const ratePercent = grossUsd > 0 ? Number(((totalLossUsd / grossUsd) * 100).toFixed(1)) : 0;

  const bySymbol = Array.from(symbolMap.entries())
    .filter(([, stats]) => stats.clawbackUsd > 0 || stats.clawbackCount > 0)
    .map(([symbol, stats]) => ({
      symbol,
      clawbackUsd: Number(stats.clawbackUsd.toFixed(2)),
      grossUsd: Number(stats.grossUsd.toFixed(2)),
      erosionPercent:
        stats.grossUsd > 0 ? Number(((stats.clawbackUsd / stats.grossUsd) * 100).toFixed(1)) : 100,
      clawbackCount: stats.clawbackCount,
      href: buildTradesHref({
        [TRADE_QUERY_KEYS.TYPE]: TRADE_TYPE_CLAWBACK,
        [TRADE_QUERY_KEYS.QUERY]: symbol
      })
    }))
    .toSorted((a, b) => b.clawbackUsd - a.clawbackUsd || b.clawbackCount - a.clawbackCount)
    .slice(0, TOP_SYMBOLS_LIMIT);

  const offenders = Array.from(offenderMap.values())
    .map((item) => ({
      ...item,
      clawbackUsd: Number(item.clawbackUsd.toFixed(2)),
      href: buildTradesHref({
        [TRADE_QUERY_KEYS.TYPE]: TRADE_TYPE_CLAWBACK,
        [tier === PersonaTierEnum.F0 ? TRADE_QUERY_KEYS.AGENT_ID : TRADE_QUERY_KEYS.TRADER_ID]:
          item.id
      })
    }))
    .toSorted((a, b) => b.clawbackUsd - a.clawbackUsd || b.clawbackCount - a.clawbackCount)
    .slice(0, TOP_OFFENDERS_LIMIT);

  return {
    totalLossUsd: Number(totalLossUsd.toFixed(2)),
    grossUsd: Number(grossUsd.toFixed(2)),
    ratePercent,
    affectedTradesCount,
    bySymbol,
    offenders
  };
}

export function analyzeSymbolMix(trades: TradeListItem[]): SymbolMixItem[] {
  const bySymbol = new Map<
    string,
    { lots: number; netRebateUsd: number; clawbackUsd: number; tradesCount: number }
  >();

  for (const trade of trades) {
    const symbol = (trade.symbol || 'OTHER').toUpperCase();
    const entry = bySymbol.get(symbol) ?? {
      lots: 0,
      netRebateUsd: 0,
      clawbackUsd: 0,
      tradesCount: 0
    };
    entry.lots += Number(trade.lots) || 0;
    entry.tradesCount += 1;
    if (isClawbackTrade(trade)) {
      const loss = Math.abs(trade.rebateUsd);
      entry.clawbackUsd += loss;
      entry.netRebateUsd -= loss;
    } else {
      entry.netRebateUsd += trade.rebateUsd;
    }
    bySymbol.set(symbol, entry);
  }

  const totalPositive = Array.from(bySymbol.values()).reduce(
    (sum, s) => sum + Math.max(0, s.netRebateUsd),
    0
  );
  const totalLots = Array.from(bySymbol.values()).reduce((sum, s) => sum + s.lots, 0);

  return Array.from(bySymbol.entries())
    .map(([symbol, stats]) => {
      const sharePercent =
        totalPositive > 0
          ? (Math.max(0, stats.netRebateUsd) / totalPositive) * 100
          : totalLots > 0
            ? (stats.lots / totalLots) * 100
            : 0;
      return {
        symbol,
        lots: Number(stats.lots.toFixed(2)),
        netRebateUsd: Number(stats.netRebateUsd.toFixed(2)),
        clawbackUsd: Number(stats.clawbackUsd.toFixed(2)),
        sharePercent: Number(sharePercent.toFixed(1)),
        tradesCount: stats.tradesCount,
        href: buildTradesHref({ [TRADE_QUERY_KEYS.QUERY]: symbol })
      };
    })
    .toSorted((a, b) => b.netRebateUsd - a.netRebateUsd || b.lots - a.lots)
    .slice(0, TOP_SYMBOLS_LIMIT);
}

export function analyzeChurnSignals(params: {
  trades: TradeListItem[];
  tree: DownlineTreeDto | null;
  branches: DownlineCashflowNode[];
  tier: PersonaTier;
  nowIso: string;
}): ChurnSignalItem[] {
  const { trades, tree, branches, tier, nowIso } = params;
  if (tier === PersonaTierEnum.F2) return [];

  const nowMs = Date.parse(nowIso);
  const recentStartMs = nowMs - DAYS_IN_WEEK * MS_PER_DAY;
  const priorStartMs = nowMs - DAYS_IN_WEEK * 2 * MS_PER_DAY;

  const memberFlow = new Map<string, { name: string; recent7dUsd: number; prior7dUsd: number }>();

  for (const branch of branches) {
    memberFlow.set(branch.id, { name: branch.name, recent7dUsd: 0, prior7dUsd: 0 });
  }

  for (const trade of trades) {
    if (isClawbackTrade(trade) || !trade.closeTime) continue;
    const closeMs = Date.parse(trade.closeTime);
    if (!Number.isFinite(closeMs) || closeMs < priorStartMs) continue;

    const key = tier === PersonaTierEnum.F0 ? trade.agentId : trade.traderId;
    if (!key) continue;

    const fallbackName = (tier === PersonaTierEnum.F0 ? trade.agentName : trade.traderName) || key;
    const bucket = memberFlow.get(key) ?? {
      name: fallbackName,
      recent7dUsd: 0,
      prior7dUsd: 0
    };
    if (closeMs >= recentStartMs) {
      bucket.recent7dUsd += trade.rebateUsd;
    } else {
      bucket.prior7dUsd += trade.rebateUsd;
    }
    memberFlow.set(key, bucket);
  }

  const signals: ChurnSignalItem[] = [];
  const filterKey =
    tier === PersonaTierEnum.F0 ? TRADE_QUERY_KEYS.AGENT_ID : TRADE_QUERY_KEYS.TRADER_ID;

  for (const [id, flow] of memberFlow.entries()) {
    if (flow.prior7dUsd > 0) {
      const dropPercent = ((flow.prior7dUsd - flow.recent7dUsd) / flow.prior7dUsd) * 100;
      if (dropPercent >= CHURN_DROP_WARN_PERCENT) {
        signals.push({
          id,
          name: flow.name,
          type: flow.recent7dUsd <= 0 ? ChurnSignalType.SILENT : ChurnSignalType.COOLING,
          recent7dUsd: Number(flow.recent7dUsd.toFixed(2)),
          prior7dUsd: Number(flow.prior7dUsd.toFixed(2)),
          dropPercent: Number(dropPercent.toFixed(0)),
          atRiskUsd: Number(Math.max(0, flow.prior7dUsd - flow.recent7dUsd).toFixed(2)),
          href: buildTradesHref({ [filterKey]: id })
        });
      }
    }
  }

  for (const branch of branches) {
    if (
      branch.volumeLots <= 0 &&
      branch.commissionUsd <= 0 &&
      !memberFlow.get(branch.id)?.prior7dUsd
    ) {
      signals.push({
        id: branch.id,
        name: branch.name,
        type: ChurnSignalType.SILENT,
        recent7dUsd: 0,
        prior7dUsd: 0,
        dropPercent: null,
        atRiskUsd: 0,
        href: `${ROUTES.DASHBOARD.NETWORK}?node=${encodeURIComponent(branch.id)}`
      });
    }
  }

  const unlinkedCount = tree?.unlinked?.length ?? 0;
  if (unlinkedCount > 0) {
    signals.unshift({
      id: 'unlinked-pool',
      name: String(unlinkedCount),
      type: ChurnSignalType.UNLINKED,
      recent7dUsd: 0,
      prior7dUsd: 0,
      dropPercent: null,
      atRiskUsd: 0,
      href: ROUTES.DASHBOARD.NETWORK
    });
  }

  return signals.toSorted((a, b) => b.atRiskUsd - a.atRiskUsd).slice(0, TOP_CHURN_SIGNALS_LIMIT);
}

export function computeVelocityMetrics(params: {
  trades: TradeListItem[];
  period: CashflowPeriod;
  totalCommission: number;
  nowIso: string;
}): { dailyRunRateUsd: number; projected30dUsd: number; momentumPct: number | null } {
  const { trades, period, totalCommission, nowIso } = params;
  const nowMs = Date.parse(nowIso);
  const recentStartMs = nowMs - DAYS_IN_WEEK * MS_PER_DAY;
  const priorStartMs = nowMs - DAYS_IN_WEEK * 2 * MS_PER_DAY;

  let recent7d = 0;
  let prior7d = 0;
  const activeDayKeys = new Set<string>();

  for (const trade of trades) {
    if (!trade.closeTime) continue;
    const closeMs = Date.parse(trade.closeTime);
    if (!Number.isFinite(closeMs)) continue;
    activeDayKeys.add(trade.closeTime.slice(0, 10));

    if (!isClawbackTrade(trade)) {
      if (closeMs >= recentStartMs) recent7d += trade.rebateUsd;
      else if (closeMs >= priorStartMs) prior7d += trade.rebateUsd;
    }
  }

  const periodDays = PERIOD_DAYS_MAP[period];
  const divisor = Math.max(1, Math.min(periodDays, activeDayKeys.size || periodDays));
  const dailyRunRateUsd = Number((totalCommission / divisor).toFixed(2));
  const projected30dUsd = Number((dailyRunRateUsd * DAYS_IN_MONTH).toFixed(2));
  const momentumPct =
    prior7d > 0 ? Number((((recent7d - prior7d) / prior7d) * 100).toFixed(1)) : null;

  return { dailyRunRateUsd, projected30dUsd, momentumPct };
}
