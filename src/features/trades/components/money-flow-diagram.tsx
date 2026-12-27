import { getFormatter, getTranslations } from 'next-intl/server';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import {
  RecipientRole,
  TradeScope,
  type BranchTradeDetail,
  type TradeDetail,
  type TradeRecipient
} from '../types';
import { formatCompactAmount } from '../format';
import { findSelf } from '../own-share';
import type { FlowTooltip, FlowTooltipLine } from './flow-hover';
import { FlowSankey, type FlowModel, type FlowNode } from './flow-sankey';

interface MoneyFlowDiagramProps {
  trade: TradeDetail | BranchTradeDetail;
}

type DiagramT = Awaited<ReturnType<typeof getTranslations<'trade.diagram'>>>;
type Formatter = Awaited<ReturnType<typeof getFormatter>>;

const BRANCH = 'branch';

function amountLines(t: DiagramT, original: number, clawback: number): FlowTooltipLine[] {
  return [
    { label: t('tipOriginal'), value: formatAmount(original) },
    ...(clawback > 0
      ? [{ label: t('tipClawback'), value: formatSigned(-clawback), tone: 'down' as const }]
      : []),
    { label: t('tipFinal'), value: formatAmount(original - clawback), tone: 'strong' as const }
  ];
}

function recipientTip(t: DiagramT, r: TradeRecipient, title: string, shareLabel: string) {
  return {
    title,
    lines: [
      { label: shareLabel, value: formatPercent(r.sharePercent) },
      ...amountLines(t, r.original, r.clawback)
    ]
  };
}

function leaf(r: TradeRecipient, key: string, title: string): FlowNode {
  return {
    key,
    title,
    original: r.original,
    clawback: r.clawback,
    tone:
      r.role === RecipientRole.TRADER ? 'trader' : r.role === RecipientRole.SELF ? 'self' : 'agent'
  };
}

// F0: broker payout → self + downline branch → branch members
function exchangeModel(trade: TradeDetail, t: DiagramT, format: Formatter): FlowModel | null {
  const { recipients, commission: total } = trade;
  // Nothing to draw: the trade paid nobody
  if (recipients.length === 0 || total <= 0) return null;

  // An F0 who gave everything away has no part of their own
  const self = findSelf(recipients);
  const members = recipients.filter((r) => r !== self);
  const branchAmount = members.reduce((sum, m) => sum + m.original, 0);
  const branchClawback = members.reduce((sum, m) => sum + m.clawback, 0);
  const branchHead = members[0];
  const branchTitle = t('branchNode', {
    name: branchHead?.name ?? '',
    percent: formatPercent((branchAmount / total) * 100)
  });
  const memberTitle = (m: TradeRecipient): string =>
    t('memberNode', { name: m.name, level: m.level });

  const ariaParams = {
    ticket: trade.ticket,
    total: formatCompactAmount(total),
    currency: trade.currency,
    self: formatCompactAmount(self?.original ?? 0),
    branch: branchHead?.name ?? '',
    branchAmount: formatCompactAmount(branchAmount),
    members: format.list(
      members.map((m) =>
        m.role === RecipientRole.TRADER
          ? t('ariaTrader', { name: m.name, amount: formatCompactAmount(m.original) })
          : t('ariaAgent', { name: m.shortName, amount: formatCompactAmount(m.original) })
      ),
      { type: 'conjunction' }
    )
  };
  const ariaLabel = trade.clawback
    ? t('ariaLabel', {
        ...ariaParams,
        rate: trade.clawback.ratePercent,
        deductions: format.list(
          trade.recipients.map((r) => formatCompactAmount(r.clawback)),
          { type: 'conjunction' }
        )
      })
    : t('ariaLabelNoClawback', ariaParams);

  const nodes: FlowNode[] = [];
  const tooltips: Record<string, FlowTooltip> = {};
  if (self) {
    const title = t('selfNode', { level: self.level, percent: formatPercent(self.sharePercent) });
    nodes.push(leaf(self, 'self', title));
    tooltips.self = recipientTip(t, self, title, t('tipShare'));
  }
  if (branchHead) {
    nodes.push({
      key: BRANCH,
      title: branchTitle,
      original: branchAmount,
      clawback: branchClawback,
      tone: 'group',
      children: members.map((m) => leaf(m, m.id, memberTitle(m)))
    });
    tooltips[BRANCH] = {
      title: branchTitle,
      lines: amountLines(t, branchAmount, branchClawback)
    };
    for (const m of members) tooltips[m.id] = recipientTip(t, m, memberTitle(m), t('tipShare'));
  }

  return {
    sourceTitle: t('source', { broker: trade.broker }),
    sourceValue: t('sourceAmount', { amount: formatAmount(total), currency: trade.currency }),
    total,
    nodes,
    ariaLabel,
    tooltips
  };
}

// F1: branch amount → self + each trader; nothing above the branch
function branchModel(trade: BranchTradeDetail, t: DiagramT, format: Formatter): FlowModel | null {
  if (trade.recipients.length === 0 || trade.branchAmount <= 0) return null;

  const self = findSelf(trade.recipients);
  const members = trade.recipients.filter((r) => r !== self);
  const title = (r: TradeRecipient): string =>
    r.role === RecipientRole.SELF
      ? t('selfNode', { level: r.level, percent: formatPercent(r.sharePercent) })
      : t('memberNode', { name: r.name, level: r.level });

  const ariaParams = {
    ticket: trade.ticket,
    total: formatCompactAmount(trade.branchAmount),
    currency: trade.currency,
    self: formatCompactAmount(self?.original ?? 0),
    members: format.list(
      members.map((m) =>
        t('ariaTrader', { name: m.name, amount: formatCompactAmount(m.original) })
      ),
      { type: 'conjunction' }
    )
  };
  const ariaLabel = trade.clawback
    ? t('ariaLabelBranch', {
        ...ariaParams,
        rate: trade.clawback.ratePercent,
        deductions: format.list(
          trade.recipients.map((r) => formatCompactAmount(r.clawback)),
          { type: 'conjunction' }
        )
      })
    : t('ariaLabelBranchNoClawback', ariaParams);

  return {
    sourceTitle: t('branchSource'),
    sourceValue: t('sourceAmount', {
      amount: formatAmount(trade.branchAmount),
      currency: trade.currency
    }),
    total: trade.branchAmount,
    nodes: trade.recipients.map((r) => leaf(r, r.id, title(r))),
    ariaLabel,
    tooltips: Object.fromEntries(
      trade.recipients.map((r) => [r.id, recipientTip(t, r, title(r), t('tipBranchShare'))])
    )
  };
}

export async function MoneyFlowDiagram({ trade }: MoneyFlowDiagramProps) {
  const t = await getTranslations('trade.diagram');
  const format = await getFormatter();
  const model =
    trade.scope === TradeScope.EXCHANGE
      ? exchangeModel(trade, t, format)
      : branchModel(trade, t, format);
  if (!model) return null;
  return <FlowSankey model={model} />;
}
