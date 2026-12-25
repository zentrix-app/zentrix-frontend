'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { AffiliateTreeDirectory } from './affiliate-tree-directory';
import { ExchangeDetailTabs } from './exchange-detail-tabs';
import type { TierParentViewProps } from './tier-parent-view';

/** Phone layout: the tree fills the page and tapping a member opens its details. */
export function TierParentMobileView(props: TierParentViewProps) {
  const { selectedExchangeId, selectedNodeId, selectedNodeLabel, onSelectNode, tier } = props;
  const t = useTranslations('exchange');
  const [showAll, setShowAll] = React.useState(false);
  const treeScrollY = React.useRef(0);
  const showDetail = showAll || Boolean(selectedNodeId);

  React.useLayoutEffect(() => {
    window.scrollTo(0, showDetail ? 0 : treeScrollY.current);
  }, [showDetail, selectedNodeId]);

  const openNode: TierParentViewProps['onSelectNode'] = (id, label) => {
    treeScrollY.current = window.scrollY;
    onSelectNode(id, label);
  };

  const openAll = () => {
    treeScrollY.current = window.scrollY;
    setShowAll(true);
  };

  const backToTree = () => {
    setShowAll(false);
    if (selectedNodeId) onSelectNode(undefined, undefined);
  };

  return (
    <>
      {/* Stays mounted so search and expanded branches survive going back */}
      <div hidden={showDetail} className='space-y-3'>
        <ZButton className='w-full' onClick={openAll}>
          <Icons.history className='size-4' />
          {t('viewAllTransactions')}
        </ZButton>
        <AffiliateTreeDirectory
          tier={tier}
          selectedExchangeId={selectedExchangeId}
          selectedNodeId={selectedNodeId}
          onSelectNode={openNode}
        />
      </div>
      {showDetail && (
        <div className='space-y-3'>
          <div className='flex items-center gap-3'>
            <ZButton onClick={backToTree}>
              <Icons.chevronLeft className='size-4' />
              {t('backToTree')}
            </ZButton>
            <span className='min-w-0 truncate text-sm font-semibold'>
              {selectedNodeId ? (selectedNodeLabel ?? selectedNodeId) : t('allMembers')}
            </span>
          </div>
          <ExchangeDetailTabs {...props} />
        </div>
      )}
    </>
  );
}
