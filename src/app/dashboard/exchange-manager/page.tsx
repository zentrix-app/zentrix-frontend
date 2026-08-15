'use client';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { ExchangeSelector } from '@/features/exchange-manager/components/exchange-selector';
import { LinkExchangeModal } from '@/features/exchange-manager/components/link-exchange-modal';
import { useExchangeParams } from '@/features/exchange-manager/hooks/use-exchange-params';
import { useUser } from '@clerk/nextjs';
import { useCallback, useState } from 'react';

export default function RebateListPage() {
  const { user } = useUser();
  const [params, setParams] = useExchangeParams();

  const selectedExchangeId = params.exchange || null;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  // States for Link Exchange Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Extract Clerk User Tier & Referral Code from metadata
  const tier = (user?.publicMetadata?.tier as 'F0' | 'F1' | 'F2') || 'F0';
  const referralCode = (user?.publicMetadata?.referralCode as string) || null;

  // Handle Exchange Selector with View Transitions API support
  const handleSelectExchange = (id: string) => {
    const action = () => {
      setParams({ exchange: id, node: null });
      setSelectedNodeLabel(undefined);
    };

    if (typeof document !== 'undefined' && (document as any).startViewTransition) {
      (document as any).startViewTransition(action);
    } else {
      action();
    }
  };

  const handleBackToList = () => {
    const action = () => {
      setParams({ exchange: null, node: null });
      setSelectedNodeLabel(undefined);
    };

    if (typeof document !== 'undefined' && (document as any).startViewTransition) {
      (document as any).startViewTransition(action);
    } else {
      action();
    }
  };

  const handleSelectNode = useCallback(
    (id: string | undefined, label: string | undefined) => {
      setParams({ node: id || null });
      setSelectedNodeLabel(label);
    },
    [setParams]
  );

  return (
    <PageContainer
      pageTitle={
        selectedExchangeId ? (
          <div className='flex items-center gap-3'>
            <Button
              variant='outline'
              size='sm'
              onClick={handleBackToList}
              className='h-9 px-3 rounded-xl font-extrabold flex items-center gap-1.5 hover:bg-muted/40 text-muted-foreground hover:text-foreground text-xs sm:text-sm active:scale-95 transition-all shrink-0 bg-background/50 border-border/60'
            >
              <Icons.chevronLeft className='size-4' />
            </Button>
            <div className='h-5 w-px bg-border/50 hidden sm:block' />
            <div className='flex items-center gap-2.5'>
              <span className='text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground'>
                {selectedExchangeId}
              </span>
            </div>
          </div>
        ) : (
          'Quản lí sàn'
        )
      }
      pageDescription={''}
      pageHeaderAction={
        !selectedExchangeId ? (
          <Button
            onClick={() => setIsModalOpen(true)}
            className='flex items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 font-bold shadow-sm transition-all duration-200 cursor-pointer active:scale-95'
          >
            <Icons.add className='size-4' />
            Thêm liên kết sàn
          </Button>
        ) : (
          <div className='flex items-center gap-2.5 shrink-0'>
            <div className='flex items-center gap-2 bg-muted/20 border border-border/50 py-1.5 px-3 rounded-xl text-xs font-bold text-muted-foreground'>
              <span className='hidden sm:inline'>BẠN ĐANG ĐĂNG NHẬP VỚI TƯ CÁCH:</span>
              <span className='inline sm:hidden'>ĐẠI LÝ:</span>
              <span className='text-primary font-black uppercase tracking-wider'>{tier}</span>
            </div>
          </div>
        )
      }
    >
      <div className='flex flex-col gap-6 w-full'>
        {/* State 1: Initial Selection Grid */}
        {!selectedExchangeId ? (
          <ExchangeSelector
            selectedExchangeId={selectedExchangeId}
            onSelectExchange={handleSelectExchange}
          />
        ) : (
          /* State 2: Activated Detail State */
          <div className='animate-in fade-in duration-300'>
            {/* Active flow */}
            <ExchangeDetailContent
              tier={tier}
              selectedExchangeId={selectedExchangeId}
              referralCode={referralCode}
              selectedNodeId={selectedNodeId}
              selectedNodeLabel={selectedNodeLabel}
              onSelectNode={handleSelectNode}
            />
          </div>
        )}
      </div>

      {/* Add Identity/Exchange Modal */}
      <LinkExchangeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </PageContainer>
  );
}
