'use client';

import PageContainer from '@/components/layout/page-container';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { ExchangeDetailHeader } from '@/features/exchange-manager/components/exchange-detail-header';
import { ExchangeSelector } from '@/features/exchange-manager/components/exchange-selector';
import { LinkExchangeModal } from '@/features/exchange-manager/components/link-exchange-modal';
import { useExchangeParams } from '@/features/exchange-manager/hooks/use-exchange-params';
import { useUser } from '@clerk/nextjs';
import { useCallback, useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';

export default function ExchangeManagerPage() {
  const t = useTranslations('exchange');
  const searchParams = useSearchParams();
  const { user } = useUser();
  const [params, setParams] = useExchangeParams();

  const selectedExchangeId = params.exchange || null;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  // States for Link Exchange Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (searchParams?.get('modal') === 'link') {
      setIsModalOpen(true);
    }
  }, [searchParams]);

  // Extract Clerk User Tier & Referral Code from metadata
  const tier = (user?.publicMetadata?.tier as 'F0' | 'F1' | 'F2') || 'F0';
  const referralCode = (user?.publicMetadata?.referralCode as string) || null;

  // Handle Exchange Selector with View Transitions API support
  const startTransition = (action: () => void) => {
    if (typeof document !== 'undefined' && 'startViewTransition' in document) {
      const docWithTransition = document as Document & {
        startViewTransition: (cb: () => void) => void;
      };
      if (typeof docWithTransition.startViewTransition === 'function') {
        docWithTransition.startViewTransition(action);
        return;
      }
    }
    action();
  };

  const handleSelectExchange = (id: string) => {
    startTransition(() => {
      setParams({ exchange: id, node: null, search: null });
    });
  };

  const handleBackToList = () => {
    startTransition(() => {
      setParams({ exchange: null, node: null, search: null });
      setSelectedNodeLabel(undefined);
    });
  };

  const handleSelectNode = useCallback(
    (id: string | undefined, label: string | undefined) => {
      setParams({ node: id || null });
      setSelectedNodeLabel(label);
    },
    [setParams]
  );

  return (
    <PageContainer>
      <div className='flex flex-col gap-5 w-full'>
        {/* State 1: Broker Selection Grid */}
        {!selectedExchangeId ? (
          <div className='space-y-4'>
            <div className='space-y-1'>
              <h2 className='text-2xl font-black tracking-tight text-foreground'>{t('title')}</h2>
              <p className='text-xs font-semibold text-muted-foreground'>{t('subtitle')}</p>
            </div>

            <ExchangeSelector
              selectedExchangeId={selectedExchangeId}
              onSelectExchange={handleSelectExchange}
              onOpenLinkModal={() => setIsModalOpen(true)}
            />
          </div>
        ) : (
          /* State 2: Active Broker Detail Flow */
          <div className='space-y-5 animate-in fade-in duration-300'>
            {/* Broker Detail Header Bar */}
            <ExchangeDetailHeader onBack={handleBackToList} tier={tier} />

            {/* Split Panel Workspace: Tree Diagram + Realtime Transactions / Metrics */}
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

      {/* Add Identity / Exchange API Modal */}
      <LinkExchangeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </PageContainer>
  );
}
