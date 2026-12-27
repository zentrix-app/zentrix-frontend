import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { NetworkStats } from './network-stats';
import { NetworkStatsSkeleton } from './network-stats-skeleton';
import { NetworkView } from './network-view';
import { NetworkExportButton } from './network-export-buttons';
import { getNetworkViewer } from '../server/network-viewer';
import { networkService } from '../service';

export async function NetworkOverviewPage() {
  const { tenantId, tenantUserId, authOptions } = await getNetworkViewer();

  const period = networkService.getNetworkPeriod(tenantId, tenantUserId, authOptions);
  const [t, data] = await Promise.all([
    getTranslations('network'),
    networkService.getNetworkOverview(tenantId, tenantUserId, authOptions)
  ]);
  const tenant = getCurrentTenant();

  return (
    <PageContainer
      pageEyebrow={t('eyebrow', { exchange: tenant.exchange.name })}
      pageTitle={t('title')}
      pageHeaderAction={<NetworkExportButton data={data} />}
    >
      <Suspense fallback={<NetworkStatsSkeleton />}>
        <NetworkStats period={period} unlinked={data.unlinked.length} />
      </Suspense>
      <NetworkView data={data} />
    </PageContainer>
  );
}
