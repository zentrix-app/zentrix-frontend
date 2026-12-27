import { TRADE_QUERY_KEYS } from '@/features/trades/constants';
import { tradesHref } from '@/features/trades/links';
import type { TradeListItem } from '@/features/trades/types';
import { TOP_SYMBOLS_LIMIT } from './constants';
import { isClawbackTrade, symbolOf } from './trade-flow';
import type { SymbolMixItem } from './types';

export function analyzeSymbolMix(trades: TradeListItem[]): SymbolMixItem[] {
  const bySymbol = new Map<
    string,
    { lots: number; netRebateUsd: number; clawbackUsd: number; tradesCount: number }
  >();

  for (const trade of trades) {
    const symbol = symbolOf(trade);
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

  return Array.from(bySymbol.entries())
    .map(([symbol, stats]) => ({
      symbol,
      lots: Number(stats.lots.toFixed(2)),
      netRebateUsd: Number(stats.netRebateUsd.toFixed(2)),
      clawbackUsd: Number(stats.clawbackUsd.toFixed(2)),
      tradesCount: stats.tradesCount,
      href: tradesHref({ [TRADE_QUERY_KEYS.QUERY]: symbol })
    }))
    .toSorted((a, b) => b.netRebateUsd - a.netRebateUsd || b.lots - a.lots)
    .slice(0, TOP_SYMBOLS_LIMIT);
}
