'use client';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { LinkExchangeBanner } from '@/features/exchange-manager/components/link-exchange-banner';
import { LinkExchangeModal } from '@/features/exchange-manager/components/link-exchange-modal';
import { useExchangeParams } from '@/features/exchange-manager/hooks/use-exchange-params';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';
import { useCallback, useState } from 'react';

export default function RebateListPage() {
  const tenant = useCurrentTenant();
  const { user } = useAppUser();
  const [params, setParams] = useExchangeParams();

  const activeExchangeId = tenant.exchange.id;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  // States for Link Exchange Modal
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Extract User Tier & Referral Code from Auth User
  const tier = user?.tier || 'F0';
  const linkedExchange = user?.linkedExchanges?.[activeExchangeId];
  const isLinked = linkedExchange?.isLinked ?? true; // Default true if already linked
  const referralCode =
    linkedExchange?.referralCode || user?.linkedExchanges?.default?.referralCode || null;

  const handleSelectNode = useCallback(
    (id: string | undefined, label: string | undefined) => {
      setParams({
        exchange: activeExchangeId,
        node: id || null
      });
      setSelectedNodeLabel(label);
    },
    [activeExchangeId, setParams]
  );

  return (
    <PageContainer
      pageTitle={
        <div className='flex items-center gap-2.5'>
          <span className='text-xl sm:text-2xl font-black uppercase tracking-tight text-foreground'>
            {tenant.exchange.name}
          </span>
        </div>
      }
      pageDescription=''
      pageHeaderAction={
        <div className='flex items-center gap-2.5 shrink-0'>
          <div className='flex items-center gap-2 bg-muted/20 border border-border/50 py-1.5 px-3 rounded-xl text-xs font-bold text-muted-foreground'>
            <span className='hidden sm:inline'>BẠN ĐANG ĐĂNG NHẬP VỚI TƯ CÁCH:</span>
            <span className='inline sm:hidden'>ĐẠI LÝ:</span>
            <span className='text-primary font-black uppercase tracking-wider'>{tier}</span>
          </div>
          {!isLinked && (
            <Button
              onClick={() => setIsModalOpen(true)}
              className='flex items-center gap-2 rounded-xl bg-primary hover:bg-primary/90 font-bold shadow-xs transition-all duration-200 cursor-pointer active:scale-95 text-xs sm:text-sm'
            >
              <Icons.add className='size-4' />
              Liên kết sàn
            </Button>
          )}
        </div>
      }
    >
      <div className='flex flex-col gap-6 w-full'>
        {!isLinked && (
          <LinkExchangeBanner tenant={tenant} onOpenLinkModal={() => setIsModalOpen(true)} />
        )}

        <div className='animate-in fade-in duration-300'>
          <ExchangeDetailContent
            tier={tier}
            selectedExchangeId={activeExchangeId}
            referralCode={referralCode}
            selectedNodeId={selectedNodeId}
            selectedNodeLabel={selectedNodeLabel}
            onSelectNode={handleSelectNode}
          />
        </div>
      </div>

      {/* Add Identity/Exchange Modal */}
      <LinkExchangeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </PageContainer>
  );
}
