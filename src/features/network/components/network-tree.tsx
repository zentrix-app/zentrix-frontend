'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import type { TreeData } from '../tree';
import { NetworkTreeEmpty } from './network-tree-empty';
import { NetworkTreeHeader } from './network-tree-header';
import { NetworkTreeRow } from './network-tree-row';
import { useNetworkTree } from './use-network-tree';
import { useTreeRowMotion } from './use-tree-row-motion';

interface NetworkTreeProps {
  // Memoize it: a new object rebuilds the whole tree
  data: TreeData;
  selectedId: string;
  onSelect: (id: string | null) => void;
}

export function NetworkTree({ data, selectedId, onSelect }: NetworkTreeProps) {
  const t = useTranslations('network');
  const searchId = React.useId();
  const listRef = React.useRef<HTMLDivElement>(null);
  const tree = useNetworkTree({ data, selectedId, onSelect, listRef });
  useTreeRowMotion(listRef, tree.rows, tree.needle);

  return (
    <div className='@container'>
      <NetworkTreeHeader
        searchId={searchId}
        query={tree.query}
        onQueryChange={tree.handleQuery}
        matched={tree.matched}
        people={tree.people}
        allOpen={tree.allOpen}
        onToggleAll={tree.toggleAll}
      />

      {tree.rows.length === 0 ? (
        <NetworkTreeEmpty query={tree.query} onClear={() => tree.handleQuery('')} />
      ) : (
        <div
          ref={listRef}
          role='tree'
          aria-label={t('tree.treeAria')}
          className='-mx-1 mt-4 max-h-[min(720px,75vh)] overflow-y-auto overscroll-contain px-1 py-0.5 [--ti:24px] @min-[520px]:[--ti:28px]'
        >
          {tree.rows.map((row) => (
            <NetworkTreeRow
              key={row.id}
              row={row}
              totals={tree.totals}
              selected={row.id === selectedId}
              tabbable={row.id === tree.tabbableId}
              needle={tree.needle}
              onActivate={tree.activate}
              onToggle={tree.toggle}
              onKeyDown={tree.handleKeyDown}
              onFocusRow={tree.setFocusedId}
            />
          ))}
        </div>
      )}
    </div>
  );
}
