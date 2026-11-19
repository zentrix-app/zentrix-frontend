'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZAvatar, ZPill } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { formatR1 } from '../lib/format';
import { isPerson, matchRange, type HierarchyNode, type LineSpec, type TreeRow } from '../lib/tree';

// Guide x for a level: indent per level (--ti) plus the chevron centre (18px), minus half the 2px line
function guideLeft(level: number): string {
  return `calc(var(--ti) * ${level} + 17px)`;
}

function lineTone(dashed: boolean, active = false): string {
  if (active) return 'border-z-primary';
  return dashed ? 'border-dashed border-z-warn/60' : 'border-z-line2';
}

interface TreeLinesProps {
  row: TreeRow;
  selected: boolean;
}

function TreeLines({ row, selected }: TreeLinesProps) {
  const { depth, rails, elbow } = row;
  const stem = row.type === 'node' ? row.stem : null;
  return (
    <span aria-hidden='true' className='pointer-events-none absolute inset-0'>
      {rails.map((rail: LineSpec, level) =>
        rail.show ? (
          <span
            key={level}
            className={cn('absolute inset-y-0 w-0 border-l-2', lineTone(rail.dashed))}
            style={{ left: guideLeft(level) }}
          />
        ) : null
      )}
      {elbow && !elbow.last && (
        <span
          className={cn('absolute inset-y-0 w-0 border-l-2', lineTone(elbow.dashed))}
          style={{ left: guideLeft(depth - 1) }}
        />
      )}
      {elbow && (
        <span
          className={cn(
            'absolute top-0 h-1/2 rounded-bl-[8px] border-b-2 border-l-2',
            lineTone(elbow.dashed, selected)
          )}
          style={{ left: guideLeft(depth - 1), width: 'calc(var(--ti) - 17px)' }}
        />
      )}
      {stem && (
        <span
          className={cn(
            'absolute top-[calc(50%+12px)] bottom-0 w-0 border-l-2',
            lineTone(stem.dashed)
          )}
          style={{ left: guideLeft(depth) }}
        />
      )}
    </span>
  );
}

interface HighlightProps {
  text: string;
  needle: string;
}

function Highlight({ text, needle }: HighlightProps) {
  const value = text.normalize('NFC');
  const range = matchRange(value, needle);
  if (!range) return <>{value}</>;
  const [start, end] = range;
  return (
    <>
      {value.slice(0, start)}
      <mark className='bg-z-warn/30 rounded-[3px] text-inherit'>{value.slice(start, end)}</mark>
      {value.slice(end)}
    </>
  );
}

// When only an email / account / code matched, show it under the name
function MatchedKey({ node, needle }: { node: HierarchyNode; needle: string }) {
  if (!needle || matchRange(node.name, needle)) return null;
  const key = node.keys.find((k) => matchRange(k, needle));
  if (!key) return null;
  return (
    <span className='text-z-muted block truncate text-[11px]'>
      <Highlight text={key} needle={needle} />
    </span>
  );
}

interface MetricProps {
  value: string;
  label: string;
  className?: string;
}

function Metric({ value, label, className }: MetricProps) {
  return (
    <span className={cn('flex w-[68px] shrink-0 flex-col items-end leading-[1.25]', className)}>
      <span className='num text-[13px] font-semibold'>{value}</span>
      <span className='text-z-muted text-[11px]'>{label}</span>
    </span>
  );
}

interface ChevronProps {
  expanded: boolean;
  onToggle: () => void;
  className?: string;
}

// Mouse affordance only; keyboard users expand with the arrow keys
function Chevron({ expanded, onToggle, className }: ChevronProps) {
  return (
    <span
      aria-hidden='true'
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={cn(
        'inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-current/10',
        className
      )}
    >
      <Icons.chevronRight
        size={16}
        className={cn(
          'transition-transform duration-200 motion-reduce:transition-none',
          expanded && 'rotate-90'
        )}
      />
    </span>
  );
}

const cardBase =
  'relative flex items-center gap-2.5 rounded-xl border pl-2 transition-colors group-focus-visible/row:outline-2 group-focus-visible/row:outline-offset-1 group-focus-visible/row:outline-z-primary';

function selectable(selected: boolean): string {
  return selected ? 'border-z-primary bg-z-primary-soft' : 'border-transparent hover:bg-z-hover';
}

// Totals from the full tree, stable while the search prunes rows
export interface TreeTotals {
  agents: number;
  traders: number;
  unlinkedLots: number;
}

export interface NetworkTreeRowProps {
  row: TreeRow;
  totals: TreeTotals;
  selected: boolean;
  tabbable: boolean;
  needle: string;
  onActivate: (row: TreeRow) => void;
  onToggle: (id: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>, row: TreeRow) => void;
  onFocusRow: (id: string) => void;
}

export function NetworkTreeRow({
  row,
  totals,
  selected,
  tabbable,
  needle,
  onActivate,
  onToggle,
  onKeyDown,
  onFocusRow
}: NetworkTreeRowProps) {
  const isNode = row.type === 'node';
  const canSelect = isNode && isPerson(row.node.kind);

  return (
    <div
      role='treeitem'
      data-row-id={row.id}
      tabIndex={tabbable ? 0 : -1}
      aria-level={row.depth + 1}
      aria-posinset={row.posInSet}
      aria-setsize={row.setSize}
      aria-expanded={isNode && row.expandable ? row.expanded : undefined}
      aria-selected={canSelect ? selected : undefined}
      onClick={() => onActivate(row)}
      onKeyDown={(e) => onKeyDown(e, row)}
      onFocus={(e) => {
        if (e.target === e.currentTarget) onFocusRow(row.id);
      }}
      className='group/row relative cursor-pointer py-[2px] outline-none select-none'
      style={{ paddingLeft: `calc(var(--ti) * ${row.depth})` }}
    >
      <TreeLines row={row} selected={selected} />
      <RowCard row={row} totals={totals} selected={selected} needle={needle} onToggle={onToggle} />
    </div>
  );
}

interface RowCardProps {
  row: TreeRow;
  totals: TreeTotals;
  selected: boolean;
  needle: string;
  onToggle: (id: string) => void;
}

function RowCard({ row, totals, selected, needle, onToggle }: RowCardProps) {
  const t = useTranslations('network.tree');
  const tb = useTranslations('network.branch.tree');
  if (row.type === 'more') {
    return (
      <div
        className={cn(
          cardBase,
          'border-z-line2 text-z-primary-text hover:bg-z-hover min-h-9 border-dashed pr-3 text-[12px] font-semibold'
        )}
      >
        <Icons.chevronDown size={16} className='shrink-0' />
        <span className='min-w-0 flex-1 truncate'>{t('more', { count: row.next })}</span>
        <span className='num text-z-muted text-[11px] font-medium'>
          {t('moreMeta', { shown: row.shown, total: row.total })}
        </span>
      </div>
    );
  }

  if (row.type === 'remind') {
    return (
      <div
        className={cn(
          cardBase,
          'border-z-warn/60 text-z-warn-text hover:bg-z-warn-soft min-h-9 border-dashed pr-3 text-[12px] font-semibold'
        )}
      >
        <Icons.zSend size={15} className='shrink-0' />
        <span className='min-w-0 flex-1 truncate'>{t('remind', { count: row.count })}</span>
      </div>
    );
  }

  const { node, expandable, expanded } = row;
  const toggle = () => onToggle(node.id);
  const chevron = expandable ? (
    <Chevron expanded={expanded} onToggle={toggle} />
  ) : (
    <span aria-hidden='true' className='size-5 shrink-0' />
  );

  switch (node.kind) {
    case 'root':
      return (
        <div
          className={cn(
            cardBase,
            'bg-z-primary text-z-on-primary min-h-14 rounded-2xl border-transparent py-2.5 pr-4'
          )}
        >
          {chevron}
          <span className='inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-black/16 text-[11px] font-bold'>
            {node.root.initials}
          </span>
          <span className='min-w-0 flex-1 leading-[1.25]'>
            <span className='block truncate font-bold'>
              <Highlight text={node.name} needle={needle} />
            </span>
            <span className='num block truncate text-[11px] opacity-85'>
              {t('rootMeta', {
                lots: formatAmount(node.root.lots),
                kept: formatAmount(node.root.kept)
              })}
            </span>
          </span>
          <span className='num hidden shrink-0 text-[12px] font-semibold opacity-85 @min-[460px]:block'>
            {t('rootSummary', { agents: totals.agents, traders: totals.traders })}
          </span>
        </div>
      );

    case 'branchRoot':
      return (
        <div
          className={cn(
            cardBase,
            'bg-z-primary text-z-on-primary min-h-14 rounded-2xl border-transparent py-2.5 pr-4'
          )}
        >
          {chevron}
          <span className='inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-black/16 text-[11px] font-bold'>
            {node.root.initials}
          </span>
          <span className='min-w-0 flex-1 leading-[1.25]'>
            <span className='flex min-w-0 items-center gap-1.5'>
              <span className='truncate font-bold'>
                <Highlight text={node.name} needle={needle} />
              </span>
              <span className='shrink-0 rounded-md bg-black/16 px-1.5 font-mono text-[11px]'>
                {node.root.code}
              </span>
            </span>
            <span className='num block text-[11px] opacity-85'>
              {tb('rootMeta', {
                lots: formatAmount(node.root.lots),
                received: formatAmount(node.root.branchReceived),
                kept: formatAmount(node.root.youKeep)
              })}
            </span>
          </span>
          <span className='num hidden shrink-0 text-[12px] font-semibold opacity-85 @min-[560px]:block'>
            {tb('rootSummary', { count: totals.traders })}
          </span>
        </div>
      );

    case 'agent': {
      const { agent } = node;
      return (
        <div className={cn(cardBase, selectable(selected), 'min-h-[52px] py-2 pr-3')}>
          {chevron}
          <ZAvatar initials={agent.initials} tone={agent.tone} size='sm' />
          <span className='min-w-0 flex-1'>
            <span className='flex min-w-0 items-center gap-1.5'>
              <span
                className={cn(
                  'truncate text-[13px] font-semibold',
                  selected && 'text-z-primary-text'
                )}
              >
                <Highlight text={agent.name} needle={needle} />
              </span>
              <ZPill tone='pri' className='h-5 shrink-0 px-2 text-[11px]'>
                F1
              </ZPill>
              <span className='text-z-muted hidden shrink-0 font-mono text-[11px] @min-[560px]:inline'>
                <Highlight text={agent.code} needle={needle} />
              </span>
            </span>
            <MatchedKey node={node} needle={needle} />
          </span>
          <Metric
            value={String(node.totalDescendants)}
            label={t('traders')}
            className='hidden @min-[480px]:flex'
          />
          <Metric value={formatR1(agent.r1)} label={t('r1')} className='hidden @min-[400px]:flex' />
          <Metric value={formatAmount(agent.lots)} label={t('lot')} />
        </div>
      );
    }

    case 'group':
      return (
        <div
          className={cn(
            cardBase,
            'border-z-warn/70 bg-z-warn-soft hover:bg-z-warn-soft min-h-[52px] border-dashed py-2 pr-3'
          )}
        >
          <Chevron expanded={expanded} onToggle={toggle} className='text-z-warn-text' />
          <span className='text-z-warn inline-flex size-7 shrink-0 items-center justify-center'>
            <Icons.zLink size={16} />
          </span>
          <span className='min-w-0 flex-1'>
            <span className='block truncate text-[13px] font-semibold'>
              {t('groupTitle', { count: node.totalDescendants })}
            </span>
            <span className='text-z-text2 block truncate text-[11px]'>{t('groupMeta')}</span>
          </span>
          <Metric value={formatAmount(totals.unlinkedLots)} label={t('lot')} />
        </div>
      );

    case 'trader':
    case 'unlinked':
    case 'branchTrader': {
      const { trader } = node;
      return (
        <div className={cn(cardBase, selectable(selected), 'min-h-11 py-1.5 pr-3')}>
          <ZAvatar
            initials={trader.initials}
            tone={trader.tone}
            size='sm'
            className='size-6 text-[10px]'
          />
          <span className='min-w-0 flex-1'>
            <span className='flex min-w-0 items-center gap-1.5'>
              <span
                className={cn(
                  'truncate text-[13px]',
                  selected ? 'text-z-primary-text font-semibold' : 'font-medium'
                )}
              >
                <Highlight text={trader.name} needle={needle} />
              </span>
              {trader.isNew && (
                <ZPill tone='info' className='h-5 shrink-0 px-2 text-[11px]'>
                  {t('new')}
                </ZPill>
              )}
            </span>
            <MatchedKey node={node} needle={needle} />
          </span>
          {node.kind === 'branchTrader' ? (
            <>
              <Metric value={formatAmount(node.trader.lots)} label={t('lot')} />
              <Metric
                value={formatAmount(node.trader.traderReceived)}
                label={t('traderReceives')}
                className='hidden w-[84px] @min-[480px]:flex'
              />
              <Metric
                value={formatAmount(node.trader.youKeep)}
                label={t('youKeep')}
                className='hidden w-[84px] @min-[400px]:flex'
              />
            </>
          ) : (
            <>
              <Metric
                value={formatAmount(
                  node.kind === 'trader' ? node.trader.received : node.trader.youKeep
                )}
                label={node.kind === 'trader' ? t('traderReceives') : t('youKeep')}
                className='hidden w-[84px] @min-[400px]:flex'
              />
              <Metric value={formatAmount(trader.lots)} label={t('lot')} />
            </>
          )}
        </div>
      );
    }
  }
}
