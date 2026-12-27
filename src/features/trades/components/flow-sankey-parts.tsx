import type { FlowNode, FlowNodeTone } from './flow-sankey-types';

// Layout of the 640-wide staircase: every step starts lower than the one before it, so its label
// above the bar has free space to the right
export const WIDTH = 640;
export const LAST_X = 430;
export const SOURCE_HEIGHT = 180;
export const STEP_DOWN = 54;
export const BAR = 12;
const THIN_BAND = 26;

// The drawing shrinks to half its size on a phone, so its text is larger there
const titleClass = 'fill-z-fg text-[14px] font-semibold max-[700px]:text-[19px]';
const valueClass =
  'fill-z-muted text-[13px] [font-variant-numeric:tabular-nums] max-[700px]:text-[17px]';
const bandClass =
  'fill-z-fg text-[13px] font-semibold [font-variant-numeric:tabular-nums] max-[700px]:text-[16px]';

const TONE: Record<FlowNodeTone, { fill: string; band: string; kept: string }> = {
  self: { fill: 'var(--z-primary)', band: '.30', kept: '1' },
  agent: { fill: 'var(--z-primary)', band: '.20', kept: '.7' },
  trader: { fill: 'var(--z-info)', band: '.24', kept: '1' }
};
const PASSED_OPACITY = '.4';

export interface PlacedNode {
  node: FlowNode;
  x: number;
  top: number;
  height: number;
  // Height of what goes on, at the bottom of the bar
  passedHeight: number;
  // Nodes further down: their money came through here
  below: string[];
}

export function f(n: number): string {
  return n.toFixed(1);
}

// Hovering a node keeps its whole way from the source lit
const flow = ({ node, below }: PlacedNode) => ({
  'data-flow': [node.key, ...below].join(' '),
  'data-flow-key': node.key
});

interface BandProps {
  from: { x: number; top: number };
  to: PlacedNode;
  label?: string;
}

/** What one level hands to the next. */
export function Band({ from, to, label }: BandProps) {
  const x0 = from.x + BAR;
  const cx = f((x0 + to.x) / 2);
  const [y0, y1, h] = [from.top, to.top, to.height];
  const tone = TONE[to.node.tone];
  const middle = (y0 + y1 + h) / 2;
  return (
    <g {...flow(to)}>
      <path
        d={
          `M${f(x0)} ${f(y0)} C${cx} ${f(y0)} ${cx} ${f(y1)} ${f(to.x)} ${f(y1)} ` +
          `L${f(to.x)} ${f(y1 + h)} C${cx} ${f(y1 + h)} ${cx} ${f(y0 + h)} ${f(x0)} ${f(y0 + h)}Z`
        }
        style={{ fill: tone.fill }}
        fillOpacity={tone.band}
      />
      {label && (
        <text
          x={cx}
          // Under a band too thin to hold it
          y={f(h < THIN_BAND ? middle + h / 2 + 20 : middle + 5)}
          textAnchor={h < THIN_BAND ? 'end' : 'middle'}
          className={bandClass}
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function StepBar({ placed }: { placed: PlacedNode }) {
  const { x, top, height, passedHeight, node } = placed;
  const { fill, kept } = TONE[node.tone];
  return (
    <g {...flow(placed)} style={{ fill }}>
      <rect x={x} y={f(top)} width={BAR} height={f(height)} rx='4' fillOpacity={PASSED_OPACITY} />
      <rect
        x={x}
        y={f(top)}
        width={BAR}
        height={f(Math.max(0, height - passedHeight))}
        rx='4'
        fillOpacity={kept}
      />
    </g>
  );
}

interface StepLabelProps {
  x: number;
  top: number;
  title: string;
  detail: string;
  after?: string;
  placed?: PlacedNode;
}

export function StepLabel({ x, top, title, detail, after, placed }: StepLabelProps) {
  return (
    <g {...(placed && flow(placed))}>
      <text x={x} y={f(top - 30)} className={titleClass}>
        {title}
      </text>
      <text x={x} y={f(top - 9)} className={valueClass}>
        {after ? `${detail} →` : detail}
        {after && <tspan className='fill-z-down font-semibold'>{` ${after}`}</tspan>}
      </text>
    </g>
  );
}
