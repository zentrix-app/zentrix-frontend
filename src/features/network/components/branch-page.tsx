import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { BranchStats } from './branch-stats';
import { BranchView } from './branch-view';
import { BranchExportButton } from './network-export-buttons';
import { getNetworkViewer } from '../server/network-viewer';
import { networkService } from '../service';
import { RateGap } from '../types';

// F1 "my branch" page: own F2 traders and common R2 deal
export async function BranchPage() {
  const { tenantId, tenantUserId, brokerName, authOptions } = await getNetworkViewer();

  const [t, data, rateGaps] = await Promise.all([
    getTranslations('network.branch'),
    networkService.getBranchOverview(tenantId, tenantUserId, authOptions),
    networkService.getRateGaps(authOptions)
  ]);

  return (
    <PageContainer
      pageEyebrow={t('eyebrow', { exchange: brokerName })}
      pageTitle={t('title')}
      pageHeaderAction={<BranchExportButton data={data} />}
    >
      <BranchStats stats={data.stats} />
      <BranchView data={data} hasNoR1={rateGaps.includes(RateGap.NO_R1)} />
    </PageContainer>
  );
}
