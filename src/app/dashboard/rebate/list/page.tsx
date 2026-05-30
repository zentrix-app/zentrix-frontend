'use client';

import React, { useState, useEffect } from 'react';
import { useUser } from '@clerk/nextjs';
import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { ExchangeCards, exchangesData } from '@/features/rebate/components/exchange-cards';
import { TreeDiagram } from '@/features/rebate/components/tree-diagram';
import { LeftMetrics } from '@/features/rebate/components/left-metrics';
import { ReferralLinkForm } from '@/features/rebate/components/referral-link-form';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function RebateListPage() {
  const { user } = useUser();
  const [selectedExchangeId, setSelectedExchangeId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>(undefined);
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);
  const [f2LinkedCode, setF2LinkedCode] = useState<string | null>(null);

  // Extract Clerk User Tier
  const tier = (user?.publicMetadata?.tier as 'F0' | 'F1' | 'F2') || 'F2';

  // Load linked referral code from localStorage on mount (for demo)
  useEffect(() => {
    const savedCode = localStorage.getItem('zentrix_f2_referral_code');
    if (savedCode) {
      setF2LinkedCode(savedCode);
    }
  }, []);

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

  const handleLinkSuccess = (code: string) => {
    setF2LinkedCode(code);
  };

  return (
    <PageContainer
      pageTitle='Sàn Manager'
      pageDescription={
        selectedExchangeId
          ? `Đang theo dõi chi nhánh sàn ${selectedExchangeId.toUpperCase()}`
          : 'Quản lý phân cấp đại lý, theo dõi volume giao dịch và tỷ lệ giao kèo'
      }
    >
      <div className='flex flex-col gap-6 w-full max-w-6xl mx-auto'>
        {/* State 1: Initial Selection Grid */}
        {!selectedExchangeId ? (
          <div className='space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300'>
            <div className='flex items-center justify-between'>
              <h3 className='text-lg font-black tracking-tight text-foreground'>
                Chọn sàn giao dịch của bạn
              </h3>
            </div>

            <ExchangeCards
              onSelect={handleSelectExchange}
              selectedId={selectedExchangeId || undefined}
              tier={tier}
            />
          </div>
        ) : (
          /* State 2: Activated Detail State */
          <div className='space-y-6 animate-in fade-in duration-300'>
            {/* Control sub-header */}
            <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/40 pb-4'>
              <Button
                variant='ghost'
                onClick={handleBackToList}
                className='w-fit h-10 px-4 font-bold rounded-xl flex items-center gap-2 hover:bg-muted/40 transition-all active:scale-95 text-muted-foreground hover:text-foreground shrink-0'
              >
                <Icons.chevronLeft className='size-5' />
                Quay lại danh sách sàn
              </Button>

              <div className='flex items-center gap-3 bg-muted/20 border border-border/50 py-1.5 px-4 rounded-xl text-xs font-bold text-muted-foreground'>
                <span>ĐẠI LÝ ĐANG ĐĂNG NHẬP: </span>
                <span className='text-primary font-black uppercase tracking-wider'>{tier}</span>
              </div>
            </div>

            {/* Logical splitting by user role */}
            {tier === 'F2' && !f2LinkedCode ? (
              /* F2 not linked yet: Referral Form */
              <div className='py-8 animate-in zoom-in-95 duration-500'>
                <ReferralLinkForm onLinkSuccess={handleLinkSuccess} />
              </div>
            ) : (
              /* Active analysis flow (F0, F1 or linked F2) */
              <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-start'>
                {/* Left Column: Stats & Transaction reports */}
                <div className={tier === 'F2' ? 'lg:col-span-12' : 'lg:col-span-6'}>
                  <LeftMetrics
                    tier={tier}
                    selectedNodeId={selectedNodeId}
                    selectedNodeLabel={selectedNodeLabel}
                    selectedExchangeId={selectedExchangeId}
                  />
                </div>

                {/* Right Column: React Flow Graph Diagram (F0, F1 only) */}
                {tier !== 'F2' && (
                  <div className='lg:col-span-6 space-y-4'>
                    <TreeDiagram
                      tier={tier}
                      selectedExchangeId={selectedExchangeId}
                      onSelectNode={(id, label) => {
                        // Apply transition on node select to smooth metrics updates
                        if (
                          typeof document !== 'undefined' &&
                          (document as any).startViewTransition
                        ) {
                          (document as any).startViewTransition(() => {
                            setSelectedNodeId(id);
                            setSelectedNodeLabel(label);
                          });
                        } else {
                          setSelectedNodeId(id);
                          setSelectedNodeLabel(label);
                        }
                      }}
                      selectedNodeId={selectedNodeId}
                    />

                    {/* Fast tooltip instructions */}
                    <Alert className='bg-primary/5 border-primary/10 rounded-2xl py-3'>
                      <Icons.info className='size-4 text-primary shrink-0' />
                      <AlertTitle className='font-bold text-xs text-primary leading-none ml-1'>
                        Bảo mật cấp bậc
                      </AlertTitle>
                      <AlertDescription className='text-[10px] text-muted-foreground leading-normal mt-1 ml-1'>
                        {tier === 'F0'
                          ? 'Dữ liệu tuyến dưới được hiển thị đầy đủ F1 và F2. Cấp dưới không thể xem thông tin của bạn.'
                          : 'Bạn chỉ có thể xem F2 do chính mình tuyển dụng. Tuyến trên F0 hoàn toàn ẩn danh bảo mật.'}
                      </AlertDescription>
                    </Alert>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </PageContainer>
  );
}
