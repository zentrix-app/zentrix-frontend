import * as React from 'react';
import { Icons } from '@/components/icons';
import type { ZTone } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { formatDateTime } from '@/lib/format-date';
import { TradeScope, TradeStatus, type TradeView } from '../types';

export interface TimelineItem {
  key: string;
  tone: ZTone;
  icon: React.ReactNode;
  title: string;
  detail: string;
  reference?: string;
}

export type TimelineTranslator = (key: string, values?: Record<string, string | number>) => string;

const ICON_PROPS = { size: 15 };
const NO_RATE = '—';

const formatRate = (value: number | null): string =>
  value === null ? NO_RATE : formatPercent(value);

const CLAWBACK_DETAIL_KEY: Record<TradeView['scope'], string> = {
  exchange: 'timeline.clawbackDetail',
  branch: 'timeline.clawbackDetailBranch',
  own: 'timeline.clawbackDetailOwn'
};

// Each scope only mentions amounts and rates the viewer is allowed to see
function getStatementDetail(trade: TradeView, t: TimelineTranslator): string {
  const time = formatDateTime(trade.statementAt, false);
  if (trade.scope === TradeScope.EXCHANGE) {
    return t('timeline.statementDetail', {
      time,
      amount: formatSigned(trade.commission),
      currency: trade.currency,
      r1: formatRate(trade.splitRates.r1),
      r2: formatRate(trade.splitRates.r2)
    });
  }
  if (trade.scope === TradeScope.BRANCH) {
    return t('timeline.statementDetailBranch', {
      time,
      amount: formatSigned(trade.branchAmount),
      currency: trade.currency,
      r2: formatRate(trade.traderRate)
    });
  }
  return t('timeline.statementDetailOwn', {
    time,
    amount: formatSigned(trade.rebate),
    currency: trade.currency
  });
}

function buildClosedItem(trade: TradeView, t: TimelineTranslator): TimelineItem {
  return {
    key: 'closed',
    tone: 'up',
    icon: <Icons.zCheck {...ICON_PROPS} />,
    title: t('timeline.closedTitle'),
    detail: t('timeline.closedDetail', {
      time: formatDateTime(trade.closedAt, false),
      symbol: trade.symbol,
      volume: formatAmount(trade.volume),
      account: trade.mt5Account
    })
  };
}

function buildStatementItem(trade: TradeView, t: TimelineTranslator): TimelineItem {
  if (trade.status === TradeStatus.WAITING) {
    return {
      key: 'waiting',
      tone: 'neu',
      icon: <Icons.zLayers {...ICON_PROPS} />,
      title: t(`status.${TradeStatus.WAITING}`),
      detail: t('timeline.waitingDetail', { time: formatDateTime(trade.statementAt, false) })
    };
  }
  return {
    key: 'statement',
    tone: 'pri',
    icon: <Icons.zLayers {...ICON_PROPS} />,
    title: t('timeline.statementTitle'),
    detail: getStatementDetail(trade, t)
  };
}

function buildClawbackItem(trade: TradeView, t: TimelineTranslator): TimelineItem | null {
  const { clawback } = trade;
  if (!clawback) return null;
  return {
    key: 'clawback',
    tone: 'down',
    icon: <Icons.zUndo {...ICON_PROPS} />,
    // An F2 is told no rate
    title:
      trade.scope === TradeScope.OWN
        ? t('timeline.clawbackTitleOwn')
        : t('timeline.clawbackTitle', { rate: clawback.ratePercent }),
    detail: [
      t(CLAWBACK_DETAIL_KEY[trade.scope], {
        time: formatDateTime(clawback.at, false),
        amount: formatSigned(-clawback.amount),
        currency: trade.currency
      }),
      clawback.reason && t('timeline.clawbackReason', { reason: t(`reasons.${clawback.reason}`) })
    ]
      .filter(Boolean)
      .join(' · '),
    reference: clawback.reference
  };
}

export function buildTimelineItems(trade: TradeView, t: TimelineTranslator): TimelineItem[] {
  return [
    buildClosedItem(trade, t),
    buildStatementItem(trade, t),
    buildClawbackItem(trade, t)
  ].filter((item): item is TimelineItem => item !== null);
}
