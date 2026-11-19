'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Icons } from '@/components/icons';
import { gsap, MOTION_OK, useGSAP } from '@/components/zentrix/motion';
import { ZButton, ZPill, zFieldClass, type ZTone } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import {
  buildHierarchy,
  buildNodes,
  expandableIds,
  filterHierarchy,
  flattenVisible,
  isPerson,
  normalizeQuery,
  PAGE_FIRST,
  PAGE_STEP,
  ROOT_ID,
  type Hierarchy,
  type TreeData,
  type TreeRow
} from '../lib/tree';
import { NetworkTreeRow, type TreeTotals } from './network-tree-row';

interface NetworkTreeProps {
  // Memoize it: a new object rebuilds the whole tree
  data: TreeData;
  selectedId: string;
  onSelect: (id: string | null) => void;
}

interface CountChip {
  key: string;
  tone: ZTone;
  label: string;
}

// Opens the root plus the branch holding the selection, paged far enough to show it
function initialView(hierarchy: Hierarchy, selectedId: string, pageFirst: number) {
  const expanded = new Set([ROOT_ID]);
  const limits: Record<string, number> = {};
  const node = hierarchy.byId.get(selectedId);
  if (node?.kind === 'agent') expanded.add(node.id);
  const isLeaf =
    node?.kind === 'trader' || node?.kind === 'unlinked' || node?.kind === 'branchTrader';
  if (isLeaf && node.parentId) {
    const parent = hierarchy.byId.get(node.parentId);
    expanded.add(node.parentId);
    const index = parent?.children.findIndex((c) => c.id === node.id) ?? 0;
    if (index >= pageFirst) {
      limits[node.parentId] =
        pageFirst + Math.ceil((index + 1 - pageFirst) / PAGE_STEP) * PAGE_STEP;
    }
  }
  return { expanded, limits };
}

export function NetworkTree({ data, selectedId, onSelect }: NetworkTreeProps) {
  const t = useTranslations('network');
  const searchId = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  const { mode } = data;
  // Copy that differs by mode lives under `branch.tree`
  const copy = mode === 'branch' ? 'branch.tree' : 'tree';
  const pageFirst = PAGE_FIRST[mode];
  const unlinkedCount = data.mode === 'network' ? data.unlinked.length : 0;

  const hierarchy = React.useMemo(
    () =>
      buildHierarchy(
        buildNodes(data, {
          rootName: t(`${copy}.rootLabel`),
          groupName: t('tree.groupLabel')
        })
      ),
    [data, copy, t]
  );

  const [query, setQuery] = React.useState('');
  const [view] = React.useState(() => initialView(hierarchy, selectedId, pageFirst));
  const [expanded, setExpanded] = React.useState<Set<string>>(view.expanded);
  const [limits, setLimits] = React.useState<Record<string, number>>(view.limits);
  const [focusedId, setFocusedId] = React.useState<string | null>(null);

  const needle = normalizeQuery(query);
  const filter = React.useMemo(
    () => (needle ? filterHierarchy(hierarchy.roots, needle) : null),
    [hierarchy, needle]
  );
  const rows = React.useMemo(
    () =>
      flattenVisible(filter ? filter.roots : hierarchy.roots, {
        expanded,
        limits,
        pageFirst,
        paging: !filter,
        canRemind: !filter && unlinkedCount > 0
      }),
    [filter, hierarchy, expanded, limits, pageFirst, unlinkedCount]
  );

  const totals: TreeTotals = React.useMemo(
    () =>
      data.mode === 'network'
        ? {
            agents: data.agents.length,
            traders: data.agents.reduce((sum, a) => sum + a.traders.length, 0),
            unlinkedLots: data.unlinked.reduce((sum, u) => sum + u.lots, 0)
          }
        : { agents: 0, traders: data.traders.length, unlinkedLots: 0 },
    [data]
  );

  const chips: CountChip[] =
    data.mode === 'network'
      ? [
          { key: 'f1', tone: 'pri', label: t('tree.countF1', { count: totals.agents }) },
          { key: 'f2', tone: 'info', label: t('tree.countF2', { count: totals.traders }) },
          {
            key: 'unlinked',
            tone: 'warn',
            label: t('tree.countUnlinked', { count: unlinkedCount })
          }
        ]
      : [
          { key: 'f2', tone: 'info', label: t('tree.countF2', { count: totals.traders }) },
          {
            key: 'active',
            tone: 'up',
            label: t('branch.tree.countActive', {
              count: data.traders.filter((tr) => tr.hasTrades).length
            })
          },
          {
            key: 'new',
            tone: 'neu',
            label: t('branch.tree.countNew', {
              count: data.traders.filter((tr) => tr.isNew).length
            })
          }
        ];

  const allExpandable = React.useMemo(() => expandableIds(hierarchy.roots), [hierarchy]);
  const allOpen = allExpandable.every((id) => expanded.has(id));

  const tabbableId =
    rows.find((r) => r.id === focusedId)?.id ??
    rows.find((r) => r.id === selectedId)?.id ??
    rows[0]?.id;

  /* ---------- Motion: rows that just appeared stagger in ---------- */

  const prevRows = React.useRef<Set<string> | null>(null);
  const prevNeedle = React.useRef(needle);
  const rowKey = rows.map((r) => r.id).join('|');

  useGSAP(
    () => {
      const list = listRef.current;
      const before = prevRows.current;
      const searching = prevNeedle.current !== needle;
      prevRows.current = new Set(rows.map((r) => r.id));
      prevNeedle.current = needle;
      // Typing re-filters the whole list; animating that would only be noise
      if (!list || !before || searching) return;
      const fresh = rows
        .filter((r) => !before.has(r.id))
        .map((r) => list.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(r.id)}"]`))
        .filter((el): el is HTMLElement => el !== null);
      if (!fresh.length) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          fresh,
          { autoAlpha: 0, y: -6 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.3,
            ease: 'power2.out',
            stagger: { amount: Math.min(0.3, fresh.length * 0.035) },
            clearProps: 'opacity,visibility,transform'
          }
        );
      });
      return () => mm.revert();
    },
    { dependencies: [rowKey], revertOnUpdate: true }
  );

  /* ---------- Actions ---------- */

  function setOpen(id: string, open: boolean): void {
    setExpanded((prev) => {
      if (prev.has(id) === open) return prev;
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggle(id: string): void {
    setOpen(id, !expanded.has(id));
  }

  function handleQuery(value: string): void {
    setQuery(value);
    const next = normalizeQuery(value);
    if (!next) return;
    // Open every branch on the path to a match
    const { ancestorIds } = filterHierarchy(hierarchy.roots, next);
    setExpanded((prev) => new Set([...prev, ...ancestorIds]));
  }

  function toggleAll(): void {
    setExpanded(allOpen ? new Set([ROOT_ID]) : new Set(allExpandable));
  }

  function activate(row: TreeRow): void {
    if (row.type === 'more') {
      const parentId = row.parentId ?? '';
      setLimits((prev) => ({ ...prev, [parentId]: row.shown + row.next }));
      // Last page removes this row, so hand focus to the first revealed trader
      const firstNew = hierarchy.byId.get(parentId)?.children[row.shown]?.id;
      const hadFocus = document.activeElement?.getAttribute('data-row-id') === row.id;
      if (hadFocus && row.shown + row.next >= row.total) {
        requestAnimationFrame(() => focusRow(firstNew));
      }
      return;
    }
    if (row.type === 'remind') {
      toast.success(t('unlinked.reminded', { count: row.count }));
      return;
    }
    const { node } = row;
    if (!isPerson(node.kind)) {
      if (row.expandable) toggle(node.id);
      return;
    }
    // Click again to deselect, like the old directory
    if (selectedId === node.id) {
      onSelect(null);
      return;
    }
    onSelect(node.id);
    if (node.kind === 'agent' && row.expandable) setOpen(node.id, true);
  }

  function focusRow(id: string | undefined): void {
    if (!id) return;
    setFocusedId(id);
    listRef.current?.querySelector<HTMLElement>(`[data-row-id="${CSS.escape(id)}"]`)?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>, row: TreeRow): void {
    const index = rows.findIndex((r) => r.id === row.id);
    const isOpenable = row.type === 'node' && row.expandable;
    switch (e.key) {
      case 'Enter':
      case ' ':
        activate(row);
        break;
      case 'ArrowDown':
        focusRow(rows[index + 1]?.id);
        break;
      case 'ArrowUp':
        focusRow(rows[index - 1]?.id);
        break;
      case 'Home':
        focusRow(rows[0]?.id);
        break;
      case 'End':
        focusRow(rows[rows.length - 1]?.id);
        break;
      case 'ArrowRight':
        if (isOpenable && !row.expanded) setOpen(row.id, true);
        else if (isOpenable) focusRow(rows[index + 1]?.id);
        break;
      case 'ArrowLeft':
        if (isOpenable && row.expanded) setOpen(row.id, false);
        else focusRow(row.parentId ?? undefined);
        break;
      default:
        return;
    }
    e.preventDefault();
  }

  // Result count covers people only, not the root row or the unlinked group
  const people = totals.agents + totals.traders + unlinkedCount;
  const matched = filter
    ? [...filter.matchedIds].filter((id) => {
        const kind = hierarchy.byId.get(id)?.kind;
        return !!kind && isPerson(kind);
      }).length
    : 0;

  return (
    <div className='@container'>
      <div className='flex flex-wrap items-center gap-2.5'>
        <div className='relative min-w-0 flex-[1_1_240px]'>
          <span className='text-z-muted pointer-events-none absolute top-[11px] left-[13px]'>
            <Icons.zSearch size={16} />
          </span>
          <input
            id={searchId}
            type='search'
            value={query}
            aria-label={t(`${copy}.searchAria`)}
            placeholder={t(`${copy}.searchPlaceholder`)}
            onChange={(e) => handleQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                handleQuery('');
              }
            }}
            className={cn(
              zFieldClass,
              'h-10 pl-10 text-sm [&::-webkit-search-cancel-button]:appearance-none',
              query ? 'pr-[104px]' : 'pr-3.5'
            )}
          />
          {query && (
            <span className='absolute inset-y-0 right-1.5 flex items-center gap-1'>
              <span aria-live='polite' className='num text-z-muted text-[11px] whitespace-nowrap'>
                {t('tree.resultCount', { matched, total: people })}
              </span>
              <button
                type='button'
                aria-label={t('tree.clearSearch')}
                onClick={() => handleQuery('')}
                className='text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-7 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2'
              >
                <Icons.close size={14} />
              </button>
            </span>
          )}
        </div>
        <div role='group' aria-label={t('tree.countsAria')} className='flex flex-wrap gap-1.5'>
          {chips.map((chip) => (
            <ZPill key={chip.key} tone={chip.tone} className='num'>
              {chip.label}
            </ZPill>
          ))}
        </div>
        {/* A branch has a single level, so the root chevron covers it */}
        {mode === 'network' && (
          <ZButton size='sm' className='ml-auto' onClick={toggleAll}>
            <Icons.chevronsDown
              size={15}
              className={cn(
                'transition-transform duration-200 motion-reduce:transition-none',
                allOpen && 'rotate-180'
              )}
            />
            {allOpen ? t('tree.collapseAll') : t('tree.expandAll')}
          </ZButton>
        )}
      </div>

      {rows.length === 0 ? (
        <div className='border-z-line2 mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed px-4 py-10 text-center'>
          <span className='text-z-muted'>
            <Icons.zSearch size={22} />
          </span>
          <span className='text-[13px] font-semibold'>{t('tree.emptyTitle')}</span>
          <span className='text-z-muted text-[12px]'>
            {t(`${copy}.emptyDescription`, { query: query.trim() })}
          </span>
          <ZButton size='sm' className='mt-1' onClick={() => handleQuery('')}>
            <Icons.close size={14} />
            {t('tree.clearSearch')}
          </ZButton>
        </div>
      ) : (
        <div
          ref={listRef}
          role='tree'
          aria-label={t(`${copy}.treeAria`)}
          className='-mx-1 mt-4 max-h-[min(720px,75vh)] overflow-y-auto overscroll-contain px-1 py-0.5 [--ti:24px] @min-[520px]:[--ti:28px]'
        >
          {rows.map((row) => (
            <NetworkTreeRow
              key={row.id}
              row={row}
              totals={totals}
              selected={row.id === selectedId}
              tabbable={row.id === tabbableId}
              needle={needle}
              onActivate={activate}
              onToggle={toggle}
              onKeyDown={handleKeyDown}
              onFocusRow={setFocusedId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
