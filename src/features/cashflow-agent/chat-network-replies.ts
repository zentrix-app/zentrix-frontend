import { findMatchedBranch } from './chat-intent';
import { cashflowSummary } from './chat-money-replies';
import { HEALTH_TONE_MAP, highlight, money, yesNo, type ReplyBuilder } from './chat-reply-format';
import { CONCENTRATION_WARN_PERCENT, TOP_REPLY_BRANCHES_LIMIT } from './constants';
import { ChatTone } from './enums';
import { downlineUnit } from './playbook-context';

export const topContributors: ReplyBuilder = ({ branches, summary, tier }, t) => {
  const { currency } = summary;
  const top = branches[0];
  if (!top) {
    return {
      content: t('contributors.none'),
      highlights: [
        highlight(t('commissionLabel'), money(summary.totalCommission, currency), ChatTone.NEU)
      ]
    };
  }

  // The commission of an F0's downline belongs to the agent and all traders, never to one person
  const unit = downlineUnit(tier);
  return {
    content: t('contributors.summary', {
      unit,
      name: top.name,
      share: top.sharePercent,
      amount: money(top.commissionUsd, currency)
    }),
    highlights: [
      highlight(t('unitTitle', { unit, name: top.name }), `${top.sharePercent}%`, ChatTone.PRI),
      highlight(
        t('contributors.activeLabel'),
        `${summary.activeBranchesCount}/${branches.length}`,
        ChatTone.INFO
      )
    ],
    table: {
      title: t('contributors.tableTitle'),
      columns: [
        t('contributors.colUnit', { unit }),
        t('contributors.colVolume'),
        t('unitCommission', { unit }),
        t('contributors.colShare')
      ],
      rows: branches.slice(0, TOP_REPLY_BRANCHES_LIMIT).map((b) => ({
        cells: [
          b.name,
          b.volumeLots.toFixed(2),
          money(b.commissionUsd, currency),
          `${b.sharePercent}%`
        ],
        tone: HEALTH_TONE_MAP[b.health]
      }))
    }
  };
};

export const riskAndAlerts: ReplyBuilder = (briefing, t) => {
  const { summary, branches, churnSignals, healthScore, healthStatus } = briefing;
  const topShare = branches[0]?.sharePercent ?? 0;
  return {
    content: t('risk.summary', {
      score: healthScore,
      isNegative: yesNo(summary.availableBalance < 0),
      signals: churnSignals.length,
      idle: branches.filter((b) => b.volumeLots <= 0 && b.commissionUsd <= 0).length
    }),
    highlights: [
      highlight(t('risk.scoreLabel'), `${healthScore}/100`, HEALTH_TONE_MAP[healthStatus]),
      highlight(
        t('risk.topShareLabel'),
        `${topShare}%`,
        topShare >= CONCENTRATION_WARN_PERCENT ? ChatTone.WARN : ChatTone.UP
      ),
      highlight(
        t('risk.signalsLabel'),
        String(churnSignals.length),
        churnSignals.length > 0 ? ChatTone.WARN : ChatTone.UP
      )
    ]
  };
};

export const branchDrilldown: ReplyBuilder = (briefing, t, message) => {
  const matched = findMatchedBranch(message, briefing.branches);
  if (!matched) return cashflowSummary(briefing, t, message);
  const { currency } = briefing.summary;
  const unit = downlineUnit(briefing.tier);
  const commission = money(matched.commissionUsd, currency);
  const lots = matched.volumeLots.toFixed(2);
  return {
    content: t('drilldown.summary', {
      unit,
      name: matched.name,
      code: matched.code,
      commission,
      lots,
      share: matched.sharePercent,
      hasR1: yesNo(matched.r1Rate !== null),
      r1: matched.r1Rate ?? 0
    }),
    highlights: [
      highlight(t('unitCommission', { unit }), commission, HEALTH_TONE_MAP[matched.health]),
      highlight(t('drilldown.volumeLabel'), t('drilldown.lots', { lots }), ChatTone.INFO),
      highlight(
        t('drilldown.clawbackLabel'),
        money(matched.clawbackUsd, currency),
        matched.clawbackUsd > 0 ? ChatTone.DOWN : ChatTone.UP
      )
    ]
  };
};
