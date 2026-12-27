import { getFormatter, getTranslations } from 'next-intl/server';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { formatCompactAmount } from '../format';
import { flowSteps, type FlowStep } from '../flow-steps';
import { RecipientRole, TradeScope, type BranchTradeDetail, type TradeDetail } from '../types';
import type { FlowTooltip } from './flow-hover';
import { FlowSankey, type FlowModel, type FlowNode } from './flow-sankey';

interface MoneyFlowDiagramProps {
  trade: TradeDetail | BranchTradeDetail;
}

type FlowTrade = MoneyFlowDiagramProps['trade'];
type DiagramT = Awaited<ReturnType<typeof getTranslations<'trade.diagram'>>>;
type Formatter = Awaited<ReturnType<typeof getFormatter>>;

const VIEWER_LEVEL = { [TradeScope.EXCHANGE]: 'F0', [TradeScope.BRANCH]: 'F1' } as const;

// An F1 sees that the money comes through the F0, never what the F0 kept
const isUpline = (trade: FlowTrade, step: FlowStep): boolean =>
  trade.scope === TradeScope.BRANCH && step.level === 'F0';

const passedPercent = ({ passed, received }: FlowStep): string =>
  formatPercent((passed / received) * 100);

// A longer name would push its level past the card; the table below has it in full
const NAME_LIMIT = 14;
const fitName = (name: string): string =>
  name.length > NAME_LIMIT ? `${name.slice(0, NAME_LIMIT - 1)}…` : name;

function stepName(trade: FlowTrade, step: FlowStep, t: DiagramT): string {
  if (isUpline(trade, step)) return t('master');
  const { recipient, level } = step;
  const isViewer = recipient
    ? recipient.role === RecipientRole.SELF
    : level === VIEWER_LEVEL[trade.scope];
  return isViewer ? t('you') : (recipient?.shortName ?? t('agent'));
}

function stepNode(trade: FlowTrade, step: FlowStep, t: DiagramT): FlowNode {
  const { level, recipient, received, passed } = step;
  const name = stepName(trade, step, t);
  const original = recipient?.original ?? 0;
  const clawback = recipient?.clawback ?? 0;
  const amount = formatAmount(original);
  return {
    key: level,
    title: t('node', { name: fitName(name), level }),
    detail: isUpline(trade, step)
      ? t('handsOver', { percent: passedPercent(step) })
      : t(passed > 0 ? 'keeps' : 'gets', { amount }),
    after: clawback > 0 ? formatAmount(original - clawback) : undefined,
    received,
    passed,
    passedLabel: t('passed', { percent: passedPercent(step), amount: formatAmount(passed) }),
    tone: name === t('you') ? 'self' : recipient?.role === RecipientRole.TRADER ? 'trader' : 'agent'
  };
}

function stepTip(trade: FlowTrade, step: FlowStep, title: string, t: DiagramT): FlowTooltip {
  const handOver = { label: t('tipPassed'), value: formatAmount(step.passed) };
  if (isUpline(trade, step)) return { title, lines: [handOver] };
  const { sharePercent = 0, original = 0, clawback = 0 } = step.recipient ?? {};
  return {
    title,
    lines: [
      ...(step.passed > 0
        ? [{ label: t('tipReceived'), value: formatAmount(step.received) }, handOver]
        : []),
      {
        label: t(trade.scope === TradeScope.BRANCH ? 'tipBranchShare' : 'tipShare'),
        value: formatPercent(sharePercent)
      },
      { label: t('tipOriginal'), value: formatAmount(original) },
      ...(clawback > 0
        ? [{ label: t('tipClawback'), value: formatSigned(-clawback), tone: 'down' as const }]
        : []),
      { label: t('tipFinal'), value: formatAmount(original - clawback), tone: 'strong' as const }
    ]
  };
}

function ariaLabel(trade: FlowTrade, steps: FlowStep[], t: DiagramT, format: Formatter): string {
  const way = steps.map((step, i) => {
    const next = steps[i + 1];
    const values = {
      name: stepName(trade, step, t),
      kept: formatCompactAmount(step.recipient?.original ?? 0),
      passed: formatCompactAmount(step.passed),
      next: next ? stepName(trade, next, t) : ''
    };
    if (!next) return t('ariaGets', values);
    return t(isUpline(trade, step) ? 'ariaPasses' : 'ariaKeeps', values);
  });
  const values = {
    ticket: trade.ticket,
    total: formatCompactAmount(steps[0]!.received),
    currency: trade.currency,
    steps: format.list(way, { type: 'unit' })
  };
  if (!trade.clawback) return t('ariaLabel', values);
  return t('ariaLabelClawback', {
    ...values,
    rate: trade.clawback.ratePercent,
    deductions: format.list(
      trade.recipients.map((r) => formatCompactAmount(r.clawback)),
      { type: 'conjunction' }
    )
  });
}

// Broker → F0 → F1 → F2, as far down as the trade paid someone
function flowModel(trade: FlowTrade, t: DiagramT, format: Formatter): FlowModel | null {
  const steps = flowSteps(trade);
  const [first] = steps;
  // Nothing to draw: the trade paid nobody the viewer may see
  if (!first || first.received <= 0) return null;

  const nodes = steps.map((step) => stepNode(trade, step, t));
  return {
    sourceTitle: first.level === 'F0' ? t('source', { broker: trade.broker }) : t('branchSource'),
    sourceValue: t('sourceAmount', {
      amount: formatAmount(first.received),
      currency: trade.currency
    }),
    nodes,
    ariaLabel: ariaLabel(trade, steps, t, format),
    tooltips: Object.fromEntries(
      steps.map((step, i) => [step.level, stepTip(trade, step, nodes[i]!.title, t)])
    )
  };
}

export async function MoneyFlowDiagram({ trade }: MoneyFlowDiagramProps) {
  const t = await getTranslations('trade.diagram');
  const model = flowModel(trade, t, await getFormatter());
  return model && <FlowSankey model={model} />;
}
