import { PersonaTierEnum } from '@/lib/view-persona';
import { highlight, money, withHeldNote, yesNo, type ReplyBuilder } from './chat-reply-format';
import { CLAWBACK_WARN_PERCENT } from './constants';
import { ChatTone } from './enums';

export const clawbackAudit: ReplyBuilder = ({ clawback, summary: { currency } }, t) => {
  if (clawback.totalLossUsd <= 0) {
    return {
      content: t('clawback.none'),
      highlights: [highlight(t('clawback.rateLabel'), '0%', ChatTone.UP)]
    };
  }

  const top = clawback.bySymbol[0];
  const loss = money(clawback.totalLossUsd, currency);
  return {
    content: t('clawback.summary', {
      amount: loss,
      rate: clawback.ratePercent,
      count: clawback.affectedTradesCount,
      hasTop: yesNo(Boolean(top)),
      symbol: top?.symbol ?? '',
      topAmount: money(top?.clawbackUsd ?? 0, currency)
    }),
    highlights: [
      highlight(t('clawback.lossLabel'), `-${loss}`, ChatTone.DOWN),
      highlight(
        t('clawback.erosionLabel'),
        `${clawback.ratePercent}%`,
        clawback.ratePercent >= CLAWBACK_WARN_PERCENT ? ChatTone.WARN : ChatTone.INFO
      )
    ],
    table: top && {
      title: t('clawback.tableTitle'),
      columns: [t('clawback.colSymbol'), t('clawback.colTrades'), t('clawback.colClawback')],
      rows: clawback.bySymbol.map((item) => ({
        cells: [item.symbol, String(item.clawbackCount), `-${money(item.clawbackUsd, currency)}`],
        tone: ChatTone.DOWN
      }))
    }
  };
};

export const withdrawalLiquidity: ReplyBuilder = ({ summary }, t) => {
  const { currency, availableBalance, heldBalance, pendingPayout } = summary;
  const available = money(availableBalance, currency);
  const pending = money(pendingPayout, currency);
  const withdrawn = money(summary.withdrawnTotal, currency);
  return {
    content: withHeldNote(t('liquidity.summary', { available, pending, withdrawn }), summary, t),
    highlights: [
      highlight(
        t('liquidity.availableLabel'),
        available,
        availableBalance >= 0 ? ChatTone.UP : ChatTone.DOWN
      ),
      highlight(
        t('liquidity.heldLabel'),
        money(heldBalance, currency),
        heldBalance > 0 ? ChatTone.WARN : ChatTone.NEU
      ),
      highlight(
        t('liquidity.pendingLabel'),
        pending,
        pendingPayout > 0 ? ChatTone.WARN : ChatTone.NEU
      ),
      highlight(t('liquidity.withdrawnLabel'), withdrawn, ChatTone.INFO)
    ]
  };
};

// No per-lot yield: live commission and volume cover different windows
export const commissionEfficiency: ReplyBuilder = ({ summary }, t) => {
  const commission = money(summary.totalCommission, summary.currency);
  const projected = money(summary.projected30dUsd, summary.currency);
  const content = t('efficiency.summary', {
    hasDays: yesNo(summary.commissionDays !== undefined),
    days: summary.commissionDays ?? 0,
    commission,
    projected
  });
  return {
    content: withHeldNote(content, summary, t),
    highlights: [
      highlight(t('commissionLabel'), commission, ChatTone.PRI),
      highlight(t('efficiency.runRateLabel'), projected, ChatTone.INFO)
    ]
  };
};

export const cashflowSummary: ReplyBuilder = ({ summary, tier }, t) => {
  const { currency, netCashflow } = summary;
  const projected = money(summary.projected30dUsd, currency);
  const content = t('summary.content', {
    isPersonal: yesNo(tier === PersonaTierEnum.F2),
    commission: money(summary.totalCommission, currency),
    clawback: money(summary.clawbackLoss, currency),
    projected
  });
  return {
    content: withHeldNote(content, summary, t),
    highlights: [
      highlight(
        t('summary.netLabel'),
        money(netCashflow, currency),
        netCashflow >= 0 ? ChatTone.UP : ChatTone.DOWN
      ),
      highlight(t('summary.projectedLabel'), projected, ChatTone.PRI)
    ]
  };
};
