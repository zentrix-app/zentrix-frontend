import { formatAmount } from '@/lib/format-number';
import type { FlowNode, FlowNodeTone } from './flow-sankey-types';

// Layout of the 900-wide sankey: source column, first-level column, optional children column
export const WIDTH = 900;
export const TOP = 20;
export const SOURCE_HEIGHT = 240;
export const GAP = 28;
export const BAR = 14;
export const X_SOURCE = 150;
export const X_LEVEL1 = 430;
export const X_LEVEL2 = 690;
// First-level column when no node has children
export const X_LEVEL1_FLAT = 560;
export const LABEL_OFFSET = 26;

export const titleClass = 'fill-z-fg text-[14px] font-semibold';
export const valueClass = 'fill-z-muted text-[13px] [font-variant-numeric:tabular-nums]';

export const RIBBON: Record<FlowNodeTone, { fill: string; opacity: string; bar: string }> = {
  self: { fill: 'var(--z-primary)', opacity: '.30', bar: '1' },
  group: { fill: 'var(--z-primary)', opacity: '.14', bar: '0.55' },
  agent: { fill: 'var(--z-primary)', opacity: '.20', bar: '0.55' },
  trader: { fill: 'var(--z-info)', opacity: '.22', bar: '1' }
};

// Tags an element with its own hover key plus the keys that keep it highlighted
export function flow(
  key: string,
  alsoIn: string[] = []
): { 'data-flow': string; 'data-flow-key': string } {
  return { 'data-flow': [key, ...alsoIn].join(' '), 'data-flow-key': key };
}

export function f(n: number): string {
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

export interface PlacedNode {
  node: FlowNode;
  top: number;
  height: number;
  // Where its ribbon leaves the parent bar
  sourceTop: number;
  alsoIn: string[];
}

export function Ribbon({ placed, fromX, toX }: { placed: PlacedNode; fromX: number; toX: number }) {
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

export function Bar({ placed, x }: { placed: PlacedNode; x: number }) {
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
export function Label({ placed, x }: { placed: PlacedNode; x: number }) {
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
