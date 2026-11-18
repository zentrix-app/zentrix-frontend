'use client';

import { useTranslations } from 'next-intl';
import PageContainer from '@/components/layout/page-container';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { useExchangeParams } from '@/features/exchange-manager/hooks/use-exchange-params';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';
import { useCallback, useState } from 'react';

export function ExchangeManagerView() {
  const t = useTranslations('exchange');
  const tenant = useCurrentTenant();
  const { user } = useAppUser();
  const [params, setParams] = useExchangeParams();

  const activeExchangeId = tenant.exchange.id;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  const tier = user?.tier || 'F0';
  const tierLabel =
    tier === 'F2' ? 'TRADER (F2)' : tier === 'F1' ? 'SUB-IB (F1)' : 'MASTER IB (F0)';
  const referralCode = user?.referralCode || null;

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
      pageDescription={t('pageDescription')}
      pageHeaderAction={
        <div className='flex items-center gap-2 bg-muted/20 border border-border/50 py-1.5 px-3 rounded-xl text-xs font-bold text-muted-foreground shrink-0'>
          <span className='hidden sm:inline'>{t('accountRole')}</span>
          <span className='inline sm:hidden'>{t('accountRoleShort')}</span>
          <span className='text-primary font-black uppercase tracking-wider'>{tierLabel}</span>
        </div>
      }
    >
      <div className='w-full animate-in fade-in duration-300'>
        <ExchangeDetailContent
          tier={tier}
          selectedExchangeId={activeExchangeId}
          referralCode={referralCode}
          selectedNodeId={selectedNodeId}
          selectedNodeLabel={selectedNodeLabel}
          onSelectNode={handleSelectNode}
        />
      </div>
    </PageContainer>
  );
}

export const ExchangeClient = ExchangeManagerView;
