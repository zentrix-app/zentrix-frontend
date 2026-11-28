import {
  PAGE_STEP,
  type FlattenOptions,
  type HierarchyNode,
  type LineSpec,
  type TreeRow
} from './tree-types';

export function flattenVisible(roots: HierarchyNode[], options: FlattenOptions): TreeRow[] {
  const rows: TreeRow[] = [];

  function walk(
    node: HierarchyNode,
    depth: number,
    rails: LineSpec[],
    place: { pos: number; size: number; last: boolean; dashed: boolean } | null
  ): void {
    const expandable = node.children.length > 0;
    const expanded = expandable && options.expanded.has(node.id);
    const isGroup = node.kind === 'group';
    rows.push({
      type: 'node',
      id: node.id,
      parentId: node.parentId,
      node,
      depth,
      rails,
      elbow: place ? { last: place.last, dashed: place.dashed || isGroup } : null,
      posInSet: place?.pos ?? 1,
      setSize: place?.size ?? 1,
      expandable,
      expanded,
      stem: expanded ? { show: true, dashed: isGroup } : null
    });
    if (!expanded) return;

    const limit = options.limits[node.id] ?? options.pageFirst;
    const paged =
      options.paging && (node.kind === 'agent' || node.kind === 'branchRoot' || isGroup);
    const visible = paged ? node.children.slice(0, limit) : node.children;
    const hasMore = paged && visible.length < node.children.length;
    const hasRemind = isGroup && options.canRemind;
    const size = visible.length + (hasMore ? 1 : 0) + (hasRemind ? 1 : 0);
    // Children inherit our rails plus ours, which continues while we have siblings below
    const childRails = place ? [...rails, { show: !place.last, dashed: place.dashed }] : rails;

    visible.forEach((child, i) => {
      walk(child, depth + 1, childRails, {
        pos: i + 1,
        size,
        last: i + 1 === size,
        dashed: isGroup
      });
    });

    const base = { parentId: node.id, depth: depth + 1, rails: childRails, setSize: size };
    if (hasMore) {
      const pos = visible.length + 1;
      rows.push({
        ...base,
        type: 'more',
        id: `${node.id}::more`,
        elbow: { last: pos === size, dashed: isGroup },
        posInSet: pos,
        shown: visible.length,
        total: node.children.length,
        next: Math.min(PAGE_STEP, node.children.length - visible.length)
      });
    }
    if (hasRemind) {
      rows.push({
        ...base,
        type: 'remind',
        id: `${node.id}::remind`,
        elbow: { last: true, dashed: true },
        posInSet: size,
        count: node.children.length
      });
    }
  }

  roots.forEach((root) => walk(root, 0, [], null));
  return rows;
}

// Every node that can open: the root, each F1 with traders and the unlinked group
export function expandableIds(roots: HierarchyNode[]): string[] {
  const out: string[] = [];
  function visit(node: HierarchyNode): void {
    if (!node.children.length) return;
    out.push(node.id);
    node.children.forEach(visit);
  }
  roots.forEach(visit);
  return out;
}
