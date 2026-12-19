import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test';
import { createElement, type KeyboardEvent, type RefObject } from 'react';
import { renderToString } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

const toastSuccess = mock((_message: string) => undefined);

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
mock.module('sonner', () => ({ toast: { success: toastSuccess } }));

const { useTreeRowActions } = await import('@/features/network/components/use-tree-row-actions');
import type { HierarchyNode, TreeRow } from '@/features/network/tree';

type Actions = ReturnType<typeof useTreeRowActions>;
type Handlers = Parameters<typeof useTreeRowActions>[0];

const g = globalThis as Record<string, unknown>;
const GLOBAL_KEYS = ['document', 'requestAnimationFrame', 'CSS'] as const;
const originals = new Map<string, unknown>();

interface Env {
  focused: string[];
  activeRowId: string | null;
  frames: Array<() => void>;
}

function installEnv(activeRowId: string | null = null): Env {
  const env: Env = { focused: [], activeRowId, frames: [] };
  g.document = { activeElement: { getAttribute: () => env.activeRowId } };
  g.requestAnimationFrame = (cb: () => void) => env.frames.push(cb);
  g.CSS = { escape: (value: string) => value };
  return env;
}

const baseRow = (id: string, parentId: string | null) => ({
  id,
  parentId,
  depth: 0,
  rails: [],
  elbow: null,
  posInSet: 1,
  setSize: 1
});

const hierarchyNode = (
  id: string,
  parentId: string | null,
  children: HierarchyNode[] = []
): HierarchyNode => ({
  kind: 'group',
  id,
  parentId,
  tier: null,
  name: id,
  keys: [],
  children,
  totalDescendants: children.length
});

const personNode = (id: string, kind: 'unlinked' | 'agent'): HierarchyNode => {
  const base = hierarchyNode(id, null);
  if (kind === 'agent') {
    return {
      ...base,
      kind,
      agent: {
        id,
        name: id,
        shortName: id,
        initials: 'A',
        tone: 1,
        code: id,
        email: '',
        joinedAt: '',
        lots: 0,
        r1: null,
        draftR1: null,
        branchPaid: 0,
        agentReceived: 0,
        youKeep: 0,
        r2: 0,
        traderCount: 0,
        traders: [],
        history: []
      }
    };
  }
  return {
    ...base,
    kind,
    trader: {
      id,
      name: id,
      initials: 'U',
      tone: 1,
      lots: 0,
      youKeep: 0,
      isNew: false,
      email: '',
      account: ''
    }
  };
};

const nodeRow = (
  node: HierarchyNode,
  opts: { expandable?: boolean; expanded?: boolean } = {}
): TreeRow => ({
  ...baseRow(node.id, node.parentId),
  type: 'node',
  node,
  expandable: opts.expandable ?? false,
  expanded: opts.expanded ?? false,
  stem: null
});

const moreRow = (shown: number, total: number, next: number): TreeRow => ({
  ...baseRow('more-1', 'parent'),
  type: 'more',
  shown,
  total,
  next
});

const remindRow: TreeRow = { ...baseRow('remind-1', null), type: 'remind', count: 3 };

interface Harness {
  actions: Actions;
  env: Env;
  setOpen: ReturnType<typeof mock<Handlers['setOpen']>>;
  toggle: ReturnType<typeof mock<Handlers['toggle']>>;
  onSelect: ReturnType<typeof mock<Handlers['onSelect']>>;
  revealMore: ReturnType<typeof mock<Handlers['revealMore']>>;
}

interface HarnessOptions {
  rows?: TreeRow[];
  selectedId?: string;
  parent?: HierarchyNode;
  activeRowId?: string | null;
}

function setup(options: HarnessOptions = {}): Harness {
  const env = installEnv(options.activeRowId ?? null);
  const setOpen = mock<Handlers['setOpen']>(() => undefined);
  const toggle = mock<Handlers['toggle']>(() => undefined);
  const onSelect = mock<Handlers['onSelect']>(() => undefined);
  const revealMore = mock<Handlers['revealMore']>(() => undefined);
  const parent = options.parent ?? hierarchyNode('parent', null);
  let actions: Actions | undefined;
  const Probe = () => {
    actions = useTreeRowActions({
      hierarchy: { roots: [parent], byId: new Map([[parent.id, parent]]), total: 1 },
      rows: options.rows ?? [],
      selectedId: options.selectedId ?? '',
      onSelect,
      listRef: createListRef(env),
      setOpen,
      toggle,
      revealMore
    });
    return null;
  };
  renderToString(createElement(Probe));
  if (!actions) throw new Error('hook not rendered');
  return { actions, env, setOpen, toggle, onSelect, revealMore };
}

function createListRef(env: Env): RefObject<HTMLDivElement | null> {
  const container = {
    querySelector: (selector: string) => ({ focus: () => env.focused.push(selector) })
  };
  return { current: Object.assign(Object.create(null), container) };
}

function press(h: Harness, key: string, row: TreeRow): boolean {
  let prevented = false;
  const event = Object.assign(Object.create(null), {
    key,
    preventDefault: () => {
      prevented = true;
    }
  });
  h.actions.handleKeyDown(event as KeyboardEvent<HTMLDivElement>, row);
  return prevented;
}

const focusSelector = (id: string) => `[data-row-id="${id}"]`;

beforeEach(() => {
  for (const key of GLOBAL_KEYS) originals.set(key, g[key]);
  toastSuccess.mockClear();
});
afterEach(() => {
  for (const key of GLOBAL_KEYS) {
    if (originals.get(key) === undefined) delete g[key];
    else g[key] = originals.get(key);
  }
});

describe('useTreeRowActions activate', () => {
  it('toggles expandable non-person nodes only', () => {
    const open = setup();
    open.actions.activate(nodeRow(hierarchyNode('g1', null), { expandable: true }));
    expect(open.toggle).toHaveBeenCalledWith('g1');
    const closed = setup();
    closed.actions.activate(nodeRow(hierarchyNode('g2', null)));
    expect(closed.toggle).not.toHaveBeenCalled();
    expect(closed.onSelect).not.toHaveBeenCalled();
  });

  it('selects a person, and deselects when already selected', () => {
    const fresh = setup();
    fresh.actions.activate(nodeRow(personNode('u1', 'unlinked')));
    expect(fresh.onSelect).toHaveBeenCalledWith('u1');
    const again = setup({ selectedId: 'u1' });
    again.actions.activate(nodeRow(personNode('u1', 'unlinked')));
    expect(again.onSelect).toHaveBeenCalledWith(null);
    expect(again.setOpen).not.toHaveBeenCalled();
  });

  it('opens an expandable agent after selecting it', () => {
    const h = setup();
    h.actions.activate(nodeRow(personNode('a1', 'agent'), { expandable: true }));
    expect(h.onSelect).toHaveBeenCalledWith('a1');
    expect(h.setOpen).toHaveBeenCalledWith('a1', true);
    const leaf = setup();
    leaf.actions.activate(nodeRow(personNode('a2', 'agent')));
    expect(leaf.setOpen).not.toHaveBeenCalled();
  });

  it('shows a reminder toast for remind rows', () => {
    setup().actions.activate(remindRow);
    expect(toastSuccess).toHaveBeenCalledWith('network.unlinked.reminded{"count":3}');
  });

  it('reveals more rows and focuses the first new one on the last page', () => {
    const child = hierarchyNode('c2', 'parent');
    const parent = hierarchyNode('parent', null, [hierarchyNode('c1', 'parent'), child]);
    const h = setup({ parent, activeRowId: 'more-1' });
    h.actions.activate(moreRow(1, 2, 1));
    expect(h.revealMore).toHaveBeenCalledWith('parent', 2);
    h.env.frames.forEach((frame) => frame());
    expect(h.env.focused).toEqual([focusSelector('c2')]);
  });

  it('does not move focus when more is not the last page or had no focus', () => {
    const partial = setup({ activeRowId: 'more-1' });
    partial.actions.activate(moreRow(1, 5, 1));
    expect(partial.revealMore).toHaveBeenCalledWith('parent', 2);
    expect(partial.env.frames).toHaveLength(0);
    const unfocused = setup({ activeRowId: 'other' });
    unfocused.actions.activate(moreRow(1, 2, 1));
    expect(unfocused.env.frames).toHaveLength(0);
  });
});

describe('useTreeRowActions handleKeyDown', () => {
  const first = nodeRow(hierarchyNode('r1', null));
  const second = nodeRow(hierarchyNode('r2', 'r1'), { expandable: true, expanded: false });
  const third = nodeRow(hierarchyNode('r3', 'r1'));
  const rows = [first, second, third];

  it('ignores unhandled keys without preventing default', () => {
    const h = setup({ rows });
    expect(press(h, 'a', second)).toBe(false);
    expect(h.env.focused).toEqual([]);
  });

  it('activates on Enter and Space and prevents default', () => {
    const h = setup({ rows });
    expect(press(h, 'Enter', nodeRow(hierarchyNode('g', null), { expandable: true }))).toBe(true);
    expect(press(h, ' ', nodeRow(hierarchyNode('g', null), { expandable: true }))).toBe(true);
    expect(h.toggle).toHaveBeenCalledTimes(2);
  });

  it('moves focus with ArrowDown, ArrowUp, Home and End', () => {
    const h = setup({ rows });
    expect(press(h, 'ArrowDown', second)).toBe(true);
    press(h, 'ArrowUp', second);
    press(h, 'Home', second);
    press(h, 'End', second);
    expect(h.env.focused).toEqual(['r3', 'r1', 'r1', 'r3'].map(focusSelector));
  });

  it('does nothing at the list edges but still prevents default', () => {
    const h = setup({ rows });
    expect(press(h, 'ArrowUp', first)).toBe(true);
    press(h, 'ArrowDown', third);
    expect(h.env.focused).toEqual([]);
  });

  it('ArrowRight opens a collapsed row, else focuses the next row', () => {
    const h = setup({ rows });
    press(h, 'ArrowRight', second);
    expect(h.setOpen).toHaveBeenCalledWith('r2', true);
    const expanded = nodeRow(hierarchyNode('r2', 'r1'), { expandable: true, expanded: true });
    press(h, 'ArrowRight', expanded);
    expect(h.env.focused).toEqual([focusSelector('r3')]);
  });

  it('ArrowRight is a no-op on non-openable rows', () => {
    const h = setup({ rows });
    expect(press(h, 'ArrowRight', third)).toBe(true);
    expect(h.setOpen).not.toHaveBeenCalled();
    expect(h.env.focused).toEqual([]);
  });

  it('ArrowLeft closes an expanded row, else focuses the parent', () => {
    const h = setup({ rows });
    const expanded = nodeRow(hierarchyNode('r2', 'r1'), { expandable: true, expanded: true });
    press(h, 'ArrowLeft', expanded);
    expect(h.setOpen).toHaveBeenCalledWith('r2', false);
    press(h, 'ArrowLeft', third);
    press(h, 'ArrowLeft', first);
    expect(h.env.focused).toEqual([focusSelector('r1')]);
  });

  it('handles non-node rows', () => {
    const more = moreRow(0, 2, 1);
    const h = setup({ rows: [first, more, remindRow] });
    press(h, 'ArrowRight', more);
    press(h, 'ArrowDown', more);
    press(h, 'Enter', remindRow);
    expect(h.env.focused).toEqual([focusSelector('remind-1')]);
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });
});
