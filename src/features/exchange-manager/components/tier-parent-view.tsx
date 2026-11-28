'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from '@/components/ui/resizable';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Icons } from '@/components/icons';
import { Tier } from '../types';
import { TransactionTable } from './transaction-table';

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
const LeftMetrics = dynamic(() => import('./left-metrics').then((mod) => mod.LeftMetrics), {
  loading: () => (
    <div className='flex h-full w-full items-center justify-center p-8'>
      <Icons.spinner className='size-8 animate-spin text-muted-foreground' />
    </div>
  ),
  ssr: false
});

const PANEL_SIZES = {
  TREE: { default: 45, min: 30, max: 60 },
  DETAIL: { default: 50, min: 30, max: 65 }
} as const;

interface TierParentViewProps {
  selectedExchangeId: string;
  selectedNodeId: string | undefined;
  selectedNodeLabel: string | undefined;
  onSelectNode: (id: string | undefined, label: string | undefined) => void;
  referralCode: string | null;
  tier: Tier.F0 | Tier.F1;
}

export function TierParentView({
  selectedExchangeId,
  selectedNodeId,
  selectedNodeLabel,
  onSelectNode,
  referralCode,
  tier
}: TierParentViewProps) {
  const t = useTranslations('exchange');
  return (
    <div className='flex flex-col w-full h-[calc(100vh-140px)] min-h-[500px]'>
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
            <Tabs defaultValue='transactions' className='w-full h-full flex flex-col'>
              <div className='flex items-center justify-between gap-2 pb-2 shrink-0 border-b border-border/40'>
                <TabsList className='bg-muted/30 p-1 rounded-xl border border-border/40'>
                  <TabsTrigger
                    value='transactions'
                    className='text-xs font-bold gap-1.5 px-3 py-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg transition-all'
                  >
                    <Icons.history className='size-3.5' />
                    {t('realtimeTransactions')}
                  </TabsTrigger>
                  <TabsTrigger
                    value='metrics'
                    className='text-xs font-bold gap-1.5 px-3 py-1 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground rounded-lg transition-all'
                  >
                    <Icons.dashboard className='size-3.5' />
                    {t('detailsCommission')}
                  </TabsTrigger>
                </TabsList>
              </div>

              {/* Tab 1: Live Transactions Table */}
              <TabsContent
                value='transactions'
                className='flex-1 min-h-0 mt-2 outline-none overflow-hidden'
              >
                <TransactionTable
                  selectedExchangeId={selectedExchangeId}
                  selectedNodeId={selectedNodeId}
                />
              </TabsContent>

              {/* Tab 2: LeftMetrics & Node Details */}
              <TabsContent
                value='metrics'
                className='flex-1 min-h-0 mt-2 outline-none overflow-y-auto pr-1'
              >
                <LeftMetrics
                  tier={tier}
                  selectedNodeId={selectedNodeId}
                  selectedNodeLabel={selectedNodeLabel}
                  selectedExchangeId={selectedExchangeId}
                  onSelectNode={onSelectNode}
                  referralCode={referralCode}
                />
              </TabsContent>
            </Tabs>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
}
