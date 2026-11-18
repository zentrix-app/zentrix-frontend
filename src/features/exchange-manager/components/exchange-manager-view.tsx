'use client';

import { useTranslations } from 'next-intl';
import PageContainer from '@/components/layout/page-container';
import { ExchangeDetailContent } from '@/features/exchange-manager/components/exchange-detail-content';
import { useExchangeManager } from '../hooks/use-exchange-manager';

export function ExchangeManagerView() {
  const t = useTranslations('exchange');
  const {
    tenant,
    tier,
    tierLabel,
    referralCode,
    activeExchangeId,
    selectedNodeId,
    selectedNodeLabel,
    handleSelectNode
  } = useExchangeManager();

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
