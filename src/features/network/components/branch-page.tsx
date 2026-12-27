import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { BranchStats } from './branch-stats';
import { BranchView } from './branch-view';
import { BranchExportButton } from './network-export-buttons';
import { getNetworkViewer } from '../server/network-viewer';
import { networkService } from '../service';

// F1 "my branch" page: own F2 traders and the common R2 deal
export async function BranchPage() {
  const { tenantId, tenantUserId, authOptions } = await getNetworkViewer();

  const [t, data] = await Promise.all([
    getTranslations('network.branch'),
    networkService.getBranchOverview(tenantId, tenantUserId, authOptions)
  ]);
  const tenant = getCurrentTenant();

  return (
    <PageContainer
      pageEyebrow={t('eyebrow', { exchange: tenant.exchange.name })}
      pageTitle={t('title')}
      pageHeaderAction={<BranchExportButton data={data} />}
    >
      <BranchStats stats={data.stats} />
      <BranchView data={data} />
    </PageContainer>
  );
}
