'use client';

import dynamic from 'next/dynamic';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Icons } from '@/components/icons';
import { useIsMobile } from '@/hooks/use-mobile';
import type { Tier } from '../types';
import { ExchangeDetailTabs } from './exchange-detail-tabs';
import { TierParentMobileView } from './tier-parent-mobile-view';

const AffiliateTreeDirectory = dynamic(
  () => import('./affiliate-tree-directory').then((mod) => mod.AffiliateTreeDirectory),
  {
    loading: () => (
      <div className='flex h-full w-full items-center justify-center p-8'>
        <Icons.spinner className='size-8 animate-spin text-muted-foreground' />
      </div>
    ),
    ssr: false
  }
);
const PANEL_SIZES = {
  TREE: { default: 45, min: 30, max: 60 },
  DETAIL: { default: 50, min: 30, max: 65 }
} as const;

export interface TierParentViewProps {
  selectedExchangeId: string;
  selectedNodeId: string | undefined;
  selectedNodeLabel: string | undefined;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
  referralCode: string | null;
  tier: Tier.F0 | Tier.F1;
}

export function TierParentView(props: TierParentViewProps) {
  const { selectedExchangeId, selectedNodeId, onSelectNode, tier } = props;
  const isMobile = useIsMobile();

  if (isMobile) return <TierParentMobileView {...props} />;

  return (
    // Hidden on phones for the first frame, before useIsMobile resolves
    <div className='flex flex-col w-full h-[calc(100vh-140px)] min-h-[500px] max-md:hidden'>
      {/* Resizable Docking Workspace */}
      <div className='flex-1 w-full min-h-0 relative overflow-hidden rounded-3xl border border-border/40 bg-card/10 backdrop-blur-sm'>
        <ResizablePanelGroup direction='horizontal' className='w-full h-full rounded-3xl'>
          {/* Left Panel: Affiliate Tree Directory */}
          <ResizablePanel
            defaultSize={PANEL_SIZES.TREE.default}
            minSize={PANEL_SIZES.TREE.min}
            maxSize={PANEL_SIZES.TREE.max}
            className='relative p-3 flex flex-col h-full'
          >
            <AffiliateTreeDirectory
              tier={tier}
              selectedExchangeId={selectedExchangeId}
              selectedNodeId={selectedNodeId}
              onSelectNode={onSelectNode}
            />
          </ResizablePanel>

          {/* Draggable Divider Handle */}
          <ResizableHandle
            withHandle
            className='bg-border/60 hover:bg-primary/50 transition-colors'
          />

          {/* Right Panel: Tabs (Realtime Transactions & Node Metrics) */}
          <ResizablePanel
            defaultSize={PANEL_SIZES.DETAIL.default}
            minSize={PANEL_SIZES.DETAIL.min}
            maxSize={PANEL_SIZES.DETAIL.max}
            className='p-3 flex flex-col h-full overflow-hidden bg-background/20'
          >
            <ExchangeDetailTabs {...props} />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
