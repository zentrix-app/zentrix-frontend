import { formatAmount } from '@/lib/format-number';
import { FlowHover, type FlowTooltip } from './flow-hover';

// self = viewer's own share, group = aggregated branch, agent/trader = individual downline
export type FlowNodeTone = 'self' | 'group' | 'agent' | 'trader';

export interface FlowNode {
  key: string;
  title: string;
  original: number;
  clawback: number;
  tone: FlowNodeTone;
  children?: FlowNode[];
}

export interface FlowModel {
  sourceTitle: string;
  sourceValue: string;
  total: number;
  nodes: FlowNode[];
  ariaLabel: string;
  tooltips: Record<string, FlowTooltip>;
}

interface FlowSankeyProps {
  model: FlowModel;
}

// Layout of the 900-wide sankey: source column, first-level column, optional children column
const WIDTH = 900;
const TOP = 20;
const SOURCE_HEIGHT = 240;
const GAP = 28;
const BAR = 14;
const X_SOURCE = 150;
const X_LEVEL1 = 430;
const X_LEVEL2 = 690;
// First-level column when no node has children
const X_LEVEL1_FLAT = 560;
const LABEL_OFFSET = 26;

const titleClass = 'fill-z-fg text-[14px] font-semibold';
const valueClass = 'fill-z-muted text-[13px] [font-variant-numeric:tabular-nums]';

const RIBBON: Record<FlowNodeTone, { fill: string; opacity: string; bar: string }> = {
  self: { fill: 'var(--z-primary)', opacity: '.30', bar: '1' },
  group: { fill: 'var(--z-primary)', opacity: '.14', bar: '0.55' },
  agent: { fill: 'var(--z-primary)', opacity: '.20', bar: '0.55' },
  trader: { fill: 'var(--z-info)', opacity: '.22', bar: '1' }
};

// Tags an element with its own hover key plus the keys that keep it highlighted
function flow(
  key: string,
  alsoIn: string[] = []
): { 'data-flow': string; 'data-flow-key': string } {
  return { 'data-flow': [key, ...alsoIn].join(' '), 'data-flow-key': key };
}

function f(n: number): string {
  return n.toFixed(1);
}

// Horizontal band between two vertical spans, curved through the midpoint
function ribbon(
  x0: number,
  y0Top: number,
  y0Bot: number,
  x1: number,
  y1Top: number,
  y1Bot: number
): string {
  const cx = f((x0 + x1) / 2);
  return (
    `M${f(x0)} ${f(y0Top)} C${cx} ${f(y0Top)} ${cx} ${f(y1Top)} ${f(x1)} ${f(y1Top)} ` +
    `L${f(x1)} ${f(y1Bot)} C${cx} ${f(y1Bot)} ${cx} ${f(y0Bot)} ${f(x0)} ${f(y0Bot)}Z`
  );
}

function AmountLabel({ x, y, node }: { x: number; y: number; node: FlowNode }) {
  return (
    <text x={x} y={y} textAnchor='start' className={valueClass}>
      {node.clawback > 0 ? `${formatAmount(node.original)} →` : formatAmount(node.original)}
      {node.clawback > 0 && (
        <tspan className='fill-z-down font-semibold'>
          {` ${formatAmount(node.original - node.clawback)}`}
        </tspan>
      )}
    </text>
  );
}

interface PlacedNode {
  node: FlowNode;
  top: number;
  height: number;
  // Where its ribbon leaves the parent bar
  sourceTop: number;
  alsoIn: string[];
}

function Ribbon({ placed, fromX, toX }: { placed: PlacedNode; fromX: number; toX: number }) {
  const tone = RIBBON[placed.node.tone];
  return (
    <path
      {...flow(placed.node.key, placed.alsoIn)}
      d={ribbon(
        fromX,
        placed.sourceTop,
        placed.sourceTop + placed.height,
        toX,
        placed.top,
        placed.top + placed.height
      )}
      style={{ fill: tone.fill }}
      fillOpacity={tone.opacity}
    />
  );
}

function Bar({ placed, x }: { placed: PlacedNode; x: number }) {
  const tone = RIBBON[placed.node.tone];
  return (
    <rect
      {...flow(placed.node.key, placed.alsoIn)}
      x={x}
      y={f(placed.top)}
      width={BAR}
      height={f(placed.height)}
      rx='4'
      style={{ fill: tone.fill }}
      fillOpacity={tone.bar}
    />
  );
}

// Leaves get a centered title + amount; groups get a title above the bar
function Label({ placed, x }: { placed: PlacedNode; x: number }) {
  const { node } = placed;
  if (node.children?.length) {
    return (
      <g {...flow(node.key, placed.alsoIn)}>
        <text x={x} y={f(placed.top - 26)} textAnchor='start' className={titleClass}>
          {node.title}
        </text>
        <text x={x} y={f(placed.top - 7)} textAnchor='start' className={valueClass}>
          {formatAmount(node.original)}
        </text>
      </g>
    );
  }
  const center = placed.top + placed.height / 2;
  return (
    <g {...flow(node.key, placed.alsoIn)}>
      <text x={x} y={f(center - 6)} textAnchor='start' className={titleClass}>
        {node.title}
      </text>
      <AmountLabel x={x} y={center + 13} node={node} />
    </g>
  );
}

export function FlowSankey({ model }: FlowSankeyProps) {
  const { total, nodes } = model;
  const scale = SOURCE_HEIGHT / total;
  const nested = nodes.some((n) => n.children?.length);
  const xLevel1 = nested ? X_LEVEL1 : X_LEVEL1_FLAT;

  const sourceTop = TOP;
  const sourceBottom = TOP + total * scale;

  // First level stacks from the top, separated by GAP
  let levelY = TOP;
  let sourceY = TOP;
  const level1: PlacedNode[] = nodes.map((node) => {
    const height = node.original * scale;
    const placed = {
      node,
      top: levelY,
      height,
      sourceTop: sourceY,
      alsoIn: (node.children ?? []).map((c) => c.key)
    };
    levelY += height + GAP;
    sourceY += height;
    return placed;
  });

  // Children spread around their parent's center, separated by GAP
  const level2: PlacedNode[] = level1.flatMap((parent) => {
    const children = parent.node.children ?? [];
    const groupHeight = parent.height + GAP * Math.max(0, children.length - 1);
    let childY = parent.top + parent.height / 2 - groupHeight / 2;
    let fromY = parent.top;
    return children.map((node) => {
      const height = node.original * scale;
      const placed = { node, top: childY, height, sourceTop: fromY, alsoIn: [parent.node.key] };
      childY += height + GAP;
      fromY += height;
      return placed;
    });
  });

  const bottom = Math.max(sourceBottom, ...[...level1, ...level2].map((n) => n.top + n.height));
  const height = bottom + GAP;
  const sourceCenter = (sourceTop + sourceBottom) / 2;

  return (
    <FlowHover tooltips={model.tooltips}>
      <svg
        data-motion-wipe=''
        suppressHydrationWarning
        viewBox={`0 0 ${WIDTH} ${f(height)}`}
        className='block h-auto w-full'
        role='img'
        aria-label={model.ariaLabel}
      >
        {level1.map((p) => (
          <Ribbon key={p.node.key} placed={p} fromX={X_SOURCE + BAR} toX={xLevel1} />
        ))}
        {level2.map((p) => (
          <Ribbon key={p.node.key} placed={p} fromX={xLevel1 + BAR} toX={X_LEVEL2} />
        ))}

        <rect
          x={X_SOURCE}
          y={f(sourceTop)}
          width={BAR}
          height={f(sourceBottom - sourceTop)}
          rx='4'
          style={{ fill: 'var(--z-text2)' }}
          fillOpacity='1'
        />
        {level1.map((p) => (
          <Bar key={p.node.key} placed={p} x={xLevel1} />
        ))}
        {level2.map((p) => (
          <Bar key={p.node.key} placed={p} x={X_LEVEL2} />
        ))}

        <text x={X_SOURCE - BAR} y={f(sourceCenter - 6)} textAnchor='end' className={titleClass}>
          {model.sourceTitle}
        </text>
        <text x={X_SOURCE - BAR} y={f(sourceCenter + 13)} textAnchor='end' className={valueClass}>
          {model.sourceValue}
        </text>

        {level1.map((p) => (
          <Label key={p.node.key} placed={p} x={xLevel1 + LABEL_OFFSET} />
        ))}
        {level2.map((p) => (
          <Label key={p.node.key} placed={p} x={X_LEVEL2 + LABEL_OFFSET} />
        ))}
      </svg>
    </FlowHover>
  );
}
