'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { MotionSwap } from '@/components/zentrix/motion';
import { ZCard, ZCardBody, ZCardHeader, ZSegmented } from '@/components/zentrix/primitives';
import type { BranchRoot, BranchTrader } from '../types';
import { TreeMode, type TreeData } from '../tree';
import { BranchTradersTable } from './branch-traders-table';
import { NetworkTree } from './network-tree';

type TradersView = 'diagram' | 'list';

interface BranchTradersCardProps {
  root: BranchRoot;
  traders: BranchTrader[];
  total: number;
  selectedId: string;
  onSelect: (id: string | null) => void;
}

export function BranchTradersCard({
  root,
  traders,
  total,
  selectedId,
  onSelect
}: BranchTradersCardProps) {
  const t = useTranslations('network.branch.traders');
  const [view, setView] = React.useState<TradersView>('diagram');
  const treeData = React.useMemo<TreeData>(
    () => ({ mode: TreeMode.BRANCH, root, traders }),
    [root, traders]
  );

  return (
    <ZCard span={8} className='self-start' aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          <ZSegmented
            ariaLabel={t('viewAria')}
            value={view}
            onValueChange={setView}
            options={[
              { value: 'diagram', label: t('diagram') },
              { value: 'list', label: t('list') }
            ]}
          />
        }
      />
      <ZCardBody className='items-stretch gap-0 pt-5 max-[700px]:pt-3'>
        <MotionSwap swapKey={view}>
          {view === 'diagram' ? (
            <NetworkTree data={treeData} selectedId={selectedId} onSelect={onSelect} />
          ) : (
            <BranchTradersTable traders={traders} total={total} />
          )}
        </MotionSwap>
      </ZCardBody>
    </ZCard>
  );
}
