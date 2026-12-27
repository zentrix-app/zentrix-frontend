import { ROUTES } from '@/config/routes';
import type { DownlineTreeDto } from '@/features/network/schema';
import { TRADE_QUERY_KEYS } from '@/features/trades/constants';
import { tradesHref } from '@/features/trades/links';
import type { TradeListItem } from '@/features/trades/types';
import { PersonaTier } from '@/lib/view-persona';
import {
  CHURN_DROP_WARN_PERCENT,
  DAYS_IN_WEEK,
  MS_PER_DAY,
  TOP_CHURN_SIGNALS_LIMIT
} from './constants';
import { ChurnSignalType } from './enums';
import { isClawbackTrade, networkNodeHref } from './trade-flow';
import type { ChurnSignalItem, DownlineCashflowNode } from './types';

export function analyzeChurnSignals(params: {
  trades: TradeListItem[];
  tree: DownlineTreeDto | null;
  branches: DownlineCashflowNode[];
  tier: PersonaTier;
  nowIso: string;
}): ChurnSignalItem[] {
  const { trades, tree, branches, tier, nowIso } = params;
  if (tier === PersonaTier.F2) return [];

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

    const key = tier === PersonaTier.F0 ? trade.agentId : trade.traderId;
    if (!key) continue;

    const fallbackName = (tier === PersonaTier.F0 ? trade.agentName : trade.traderName) || key;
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
    tier === PersonaTier.F0 ? TRADE_QUERY_KEYS.AGENT_ID : TRADE_QUERY_KEYS.TRADER_ID;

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
          href: tradesHref({ [filterKey]: id })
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
        href: networkNodeHref(branch.id)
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

/** Rebate of the last 7 days against the 7 before; null when there is nothing to compare with. */
export function computeMomentum(trades: TradeListItem[], nowIso: string): number | null {
  const nowMs = Date.parse(nowIso);
  const recentStartMs = nowMs - DAYS_IN_WEEK * MS_PER_DAY;
  const priorStartMs = nowMs - DAYS_IN_WEEK * 2 * MS_PER_DAY;
  let recent7d = 0;
  let prior7d = 0;

  for (const trade of trades) {
    const closeMs = Date.parse(trade.closeTime);
    if (!Number.isFinite(closeMs) || isClawbackTrade(trade)) continue;
    if (closeMs >= recentStartMs) recent7d += trade.rebateUsd;
    else if (closeMs >= priorStartMs) prior7d += trade.rebateUsd;
  }

  return prior7d > 0 ? Number((((recent7d - prior7d) / prior7d) * 100).toFixed(1)) : null;
}
