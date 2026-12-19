import * as React from 'react';
import { Icons } from '@/components/icons';
import type { ZTone } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { formatTradeDateTime } from '../format';
import type { TradeView } from '../types';

export interface TimelineItem {
  key: string;
  tone: ZTone;
  icon: React.ReactNode;
  title: string;
  detail: string;
  reference?: string;
}

export type TimelineTranslator = (key: string, values?: Record<string, string | number>) => string;

export interface TimelineContext {
  t: TimelineTranslator;
  formatList: (names: string[]) => string;
}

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
  const time = formatTradeDateTime(trade.statementAt, false);
  if (trade.scope === 'exchange') {
    return t('timeline.statementDetail', {
      time,
      amount: formatSigned(trade.commission),
      currency: trade.currency,
      r1: formatRate(trade.splitRates.r1),
      r2: formatRate(trade.splitRates.r2)
    });
  }
  if (trade.scope === 'branch') {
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

function getNotifiedNames(trade: TradeView, t: TimelineTranslator): string[] {
  if (trade.scope === 'own') return [t('you')];
  return trade.recipients.map((r) => (r.role === 'self' ? t('you') : r.name));
}

function buildClosedItem(trade: TradeView, t: TimelineTranslator): TimelineItem {
  return {
    key: 'closed',
    tone: 'up',
    icon: <Icons.zCheck {...ICON_PROPS} />,
    title: t('timeline.closedTitle'),
    detail: t('timeline.closedDetail', {
      time: formatTradeDateTime(trade.closedAt, false),
      symbol: trade.symbol,
      volume: formatAmount(trade.volume),
      account: trade.mt5Account
    })
  };
}

function buildStatementItem(trade: TradeView, t: TimelineTranslator): TimelineItem {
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
    title: t('timeline.clawbackTitle', { rate: clawback.ratePercent }),
    detail: t(CLAWBACK_DETAIL_KEY[trade.scope], {
      time: formatTradeDateTime(clawback.at, false),
      amount: formatSigned(-clawback.amount),
      currency: trade.currency,
      reason: t(`reasons.${clawback.reason}`)
    }),
    reference: clawback.reference
  };
}

function buildNotifiedItem(trade: TradeView, { t, formatList }: TimelineContext): TimelineItem {
  const names = getNotifiedNames(trade, t);
  return {
    key: 'notified',
    tone: 'neu',
    icon: <Icons.zBell {...ICON_PROPS} />,
    title:
      trade.scope === 'own'
        ? t('timeline.notifiedTitleOwn')
        : t('timeline.notifiedTitle', { count: names.length }),
    detail: t('timeline.notifiedDetail', { names: formatList(names) })
  };
}

export function buildTimelineItems(trade: TradeView, ctx: TimelineContext): TimelineItem[] {
  const { t } = ctx;
  return [
    buildClosedItem(trade, t),
    buildStatementItem(trade, t),
    buildClawbackItem(trade, t),
    buildNotifiedItem(trade, ctx)
  ].filter((item): item is TimelineItem => item !== null);
}
