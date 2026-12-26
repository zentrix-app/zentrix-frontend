import { Suspense } from 'react';
import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { ViewPersona } from '@/lib/view-persona';
import { BranchInviteButton } from './branch-invite-button';
import { NetworkStats } from './network-stats';
import { NetworkStatsSkeleton } from './network-stats-skeleton';
import { NetworkView } from './network-view';
import { NetworkExportButton } from './network-export-buttons';
import { getNetworkViewer } from '../server/network-viewer';
import { networkService } from '../service';

interface NetworkOverviewPageProps {
  persona?: ViewPersona;
}

export async function NetworkOverviewPage({ persona = ViewPersona.F0 }: NetworkOverviewPageProps) {
  const { user, tenantId, tenantUserId, authOptions } = await getNetworkViewer();
  // Null disables the share action until the real code is known
  const inviteCode = user.referralCode || null;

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
      pageHeaderAction={
        <>
          <NetworkExportButton data={data} />
          <BranchInviteButton code={inviteCode} />
        </>
      }
    >
      <Suspense fallback={<NetworkStatsSkeleton />}>
        <NetworkStats period={period} unlinked={data.unlinked.length} />
      </Suspense>
      <NetworkView data={data} persona={persona} />
    </PageContainer>
  );
}
