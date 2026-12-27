import { FlowHover } from './flow-hover';
import {
  BAR,
  Band,
  LAST_X,
  SOURCE_HEIGHT,
  STEP_DOWN,
  StepBar,
  StepLabel,
  WIDTH,
  f,
  type PlacedNode
} from './flow-sankey-parts';
import type { FlowModel, FlowNode } from './flow-sankey-types';

export type { FlowModel, FlowNode, FlowNodeTone } from './flow-sankey-types';

interface FlowSankeyProps {
  model: FlowModel;
}

// Where the money leaves a bar: its bottom part, below what was kept
const exitTop = ({ top, height, passedHeight }: PlacedNode): number => top + height - passedHeight;

function placeNodes(nodes: FlowNode[]): PlacedNode[] {
  const scale = SOURCE_HEIGHT / nodes[0]!.received;
  const pitch = LAST_X / nodes.length;
  let top = STEP_DOWN;
  let exit = STEP_DOWN;
  return nodes.map((node, i) => {
    top = Math.max(exit, top + STEP_DOWN);
    const placed: PlacedNode = {
      node,
      x: pitch * (i + 1),
      top,
      height: node.received * scale,
      passedHeight: node.passed * scale,
      below: nodes.slice(i + 1).map((n) => n.key)
    };
    exit = exitTop(placed);
    return placed;
  });
}

export function FlowSankey({ model }: FlowSankeyProps) {
  const placed = placeNodes(model.nodes);
  const height = Math.max(...placed.map((p) => p.top + p.height)) + BAR;

  return (
    <FlowHover tooltips={model.tooltips}>
      <svg
        data-motion-wipe=''
        suppressHydrationWarning
        viewBox={`0 0 ${WIDTH} ${f(height)}`}
        className='block h-auto w-full overflow-visible'
        role='img'
        aria-label={model.ariaLabel}
      >
        {placed.map((p, i) => {
          const from = placed[i - 1];
          return (
            <Band
              key={p.node.key}
              from={from ? { x: from.x, top: exitTop(from) } : { x: 0, top: STEP_DOWN }}
              to={p}
              label={from?.node.passedLabel}
            />
          );
        })}
        <rect
          x={0}
          y={STEP_DOWN}
          width={BAR}
          height={SOURCE_HEIGHT}
          rx='4'
          style={{ fill: 'var(--z-text2)' }}
        />
        {placed.map((p) => (
          <StepBar key={p.node.key} placed={p} />
        ))}
        <StepLabel x={0} top={STEP_DOWN} title={model.sourceTitle} detail={model.sourceValue} />
        {placed.map((p) => (
          <StepLabel
            key={p.node.key}
            x={p.x}
            top={p.top}
            title={p.node.title}
            detail={p.node.detail}
            after={p.node.after}
            placed={p}
          />
        ))}
      </svg>
    </FlowHover>
  );
}
