'use client';

import React, { useState, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import PageContainer from '@/components/layout/page-container';
import { ExchangeSelector } from '@/features/exchange-manager/components/exchange-selector';
import { ExchangeDetailHeader } from '@/features/exchange-manager/components/exchange-detail-header';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { LinkExchangeModal } from '@/features/exchange-manager/components/link-exchange-modal';

export default function RebateListPage() {
  const { user } = useUser();
  const [selectedExchangeId, setSelectedExchangeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>(undefined);
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  // States for Link Exchange Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Extract Clerk User Tier & Referral Code from metadata
  const tier = (user?.publicMetadata?.tier as 'F0' | 'F1' | 'F2') || 'F0';
  const referralCode = (user?.publicMetadata?.referralCode as string) || null;

  // Handle Exchange Selector with View Transitions API support
  const handleSelectExchange = (id: string) => {
    const action = () => {
      setSelectedExchangeId(id);
      // Reset selected nodes when changing exchange
      setSelectedNodeId(undefined);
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
      setSelectedExchangeId(null);
    };

    if (typeof document !== 'undefined' && (document as any).startViewTransition) {
      (document as any).startViewTransition(action);
    } else {
      action();
    }
  };

  const handleSelectNode = useCallback((id: string | undefined, label: string | undefined) => {
    setSelectedNodeId(id);
    setSelectedNodeLabel(label);
  }, []);

  return (
    <PageContainer
      pageTitle='Quản lí sàn '
      pageDescription={
        selectedExchangeId
          ? `Đang theo dõi chi nhánh sàn ${selectedExchangeId.toUpperCase()}`
          : 'Quản lý phân cấp đại lý, theo dõi volume giao dịch và tỷ lệ giao kèo'
      }
      pageHeaderAction={
        !selectedExchangeId ? (
          <Button
            onClick={() => setIsModalOpen(true)}
            className='flex items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 font-bold shadow-sm transition-all duration-200 cursor-pointer active:scale-95'
          >
            <Icons.add className='size-4' />
            Thêm liên kết sàn
          </Button>
        ) : null
      }
    >
      <div className='flex flex-col gap-6 w-full'>
        {/* State 1: Initial Selection Grid */}
        {!selectedExchangeId ? (
          <ExchangeSelector
            selectedExchangeId={selectedExchangeId}
            onSelectExchange={handleSelectExchange}
            tier={tier}
          />
        ) : (
          /* State 2: Activated Detail State */
          <div className='space-y-6 animate-in fade-in duration-300'>
            {/* Control sub-header */}
            <ExchangeDetailHeader onBack={handleBackToList} tier={tier} />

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
