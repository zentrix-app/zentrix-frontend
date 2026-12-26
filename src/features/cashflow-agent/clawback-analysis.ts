import { TRADE_QUERY_KEYS, TRADE_TYPE_CLAWBACK } from '@/features/trades/constants';
import type { TradeListItem } from '@/features/trades/types';
import { PersonaTierEnum, type PersonaTier } from '@/lib/view-persona';
import { TOP_OFFENDERS_LIMIT, TOP_SYMBOLS_LIMIT } from './constants';
import { isClawbackTrade, symbolOf, tradesHref } from './trade-flow';
import type { ClawbackAnalysis } from './types';

interface OffenderTotals {
  id: string;
  name: string;
  branchName?: string;
  clawbackUsd: number;
  grossUsd: number;
  clawbackCount: number;
}

// Totals of the F1 branch (for F0) or the trader (for F1) a trade belongs to
function offenderOf(
  trade: TradeListItem,
  tier: PersonaTier,
  symbol: string,
  totals: Map<string, OffenderTotals>
): OffenderTotals {
  const isF0 = tier === PersonaTierEnum.F0;
  const id =
    (isF0 ? trade.agentId || trade.traderId : trade.traderId) ||
    trade.tradingAccountNumber ||
    symbol;
  const known = totals.get(id);
  if (known) return known;
  const created: OffenderTotals = {
    id,
    name: (isF0 ? trade.agentName || trade.traderName : trade.traderName) || id,
    branchName: trade.agentName,
    clawbackUsd: 0,
    grossUsd: 0,
    clawbackCount: 0
  };
  totals.set(id, created);
  return created;
}

// rebateUsd is the gross rebate for F0, the branch's part for F1 and the own part for F2,
// so ratios here only compare amounts taken from the same trades.
export function analyzeClawbacks(trades: TradeListItem[], tier: PersonaTier): ClawbackAnalysis {
  let grossUsd = 0;
  let totalLossUsd = 0;
  let affectedTradesCount = 0;

  const symbolMap = new Map<
    string,
    { grossUsd: number; clawbackUsd: number; clawbackCount: number }
  >();
  const offenderMap = new Map<string, OffenderTotals>();

  for (const trade of trades) {
    const symbol = symbolOf(trade);
    const symEntry = symbolMap.get(symbol) ?? { grossUsd: 0, clawbackUsd: 0, clawbackCount: 0 };

    const offender =
      tier === PersonaTierEnum.F2 ? null : offenderOf(trade, tier, symbol, offenderMap);

    if (isClawbackTrade(trade)) {
      const loss = Math.abs(trade.rebateUsd);
      totalLossUsd += loss;
      affectedTradesCount += 1;
      symEntry.clawbackUsd += loss;
      symEntry.clawbackCount += 1;
      if (offender) {
        offender.clawbackUsd += loss;
        offender.clawbackCount += 1;
      }
    } else if (trade.rebateUsd > 0) {
      grossUsd += trade.rebateUsd;
      symEntry.grossUsd += trade.rebateUsd;
      if (offender) offender.grossUsd += trade.rebateUsd;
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
      href: tradesHref({
        [TRADE_QUERY_KEYS.TYPE]: TRADE_TYPE_CLAWBACK,
        [TRADE_QUERY_KEYS.QUERY]: symbol
      })
    }))
    .toSorted((a, b) => b.clawbackUsd - a.clawbackUsd || b.clawbackCount - a.clawbackCount)
    .slice(0, TOP_SYMBOLS_LIMIT);

  const offenders = Array.from(offenderMap.values())
    .filter((item) => item.clawbackCount > 0)
    .map((item) => ({
      ...item,
      clawbackUsd: Number(item.clawbackUsd.toFixed(2)),
      grossUsd: Number(item.grossUsd.toFixed(2)),
      href: tradesHref({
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
