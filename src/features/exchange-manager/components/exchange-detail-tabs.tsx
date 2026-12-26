'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { TierParentViewProps } from './tier-parent-view';
import { TransactionTable } from './transaction-table';

const LeftMetrics = dynamic(() => import('./left-metrics').then((mod) => mod.LeftMetrics), {
  loading: () => (
    <div className='flex h-full w-full items-center justify-center p-8'>
      <Icons.spinner className='size-8 animate-spin text-muted-foreground' />
    </div>
  ),
  ssr: false
});

/** Transactions and metrics of the selected node, or of the whole tree when none is selected. */
export function ExchangeDetailTabs({
  selectedExchangeId,
  selectedNodeId,
  selectedNodeLabel,
  onSelectNode,
  referralCode,
  tier
}: TierParentViewProps) {
  const t = useTranslations('exchange');

  return (
    <Tabs defaultValue='transactions' className='w-full h-full flex flex-col'>
      <div className='flex items-center justify-between gap-2 pb-2 shrink-0 border-b border-border/40'>
        <TabsList className='max-md:w-full max-md:[&_svg]:hidden bg-muted/30 p-1 rounded-xl border border-border/40'>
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
        <TransactionTable selectedExchangeId={selectedExchangeId} selectedNodeId={selectedNodeId} />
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
  );
}
