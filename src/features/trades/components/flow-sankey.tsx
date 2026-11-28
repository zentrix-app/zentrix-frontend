import { FlowHover } from './flow-hover';
import {
  BAR,
  Bar,
  GAP,
  Label,
  LABEL_OFFSET,
  Ribbon,
  SOURCE_HEIGHT,
  TOP,
  WIDTH,
  X_LEVEL1,
  X_LEVEL1_FLAT,
  X_LEVEL2,
  X_SOURCE,
  f,
  titleClass,
  valueClass,
  type PlacedNode
} from './flow-sankey-parts';
import type { FlowModel } from './flow-sankey-types';

export type { FlowModel, FlowNode, FlowNodeTone } from './flow-sankey-types';

interface FlowSankeyProps {
  model: FlowModel;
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
