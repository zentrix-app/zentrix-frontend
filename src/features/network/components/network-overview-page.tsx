import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { UnavailableButton } from '@/components/zentrix/unavailable-button';
import type { ViewPersona } from '@/lib/view-persona';
import { BranchInviteButton } from './branch-invite-button';
import { NetworkStats } from './network-stats';
import { NetworkView } from './network-view';
import { getNetworkViewer } from '../server/network-viewer';
import { networkService } from '../service';

interface NetworkOverviewPageProps {
  persona?: ViewPersona;
}

export async function NetworkOverviewPage({ persona = 'f0' }: NetworkOverviewPageProps) {
  const { user, tenantId, tenantUserId, authOptions } = await getNetworkViewer();
  // Null disables the share action until the real code is known
  const inviteCode = user.referralCode || null;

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
          <UnavailableButton>
            <Icons.zDownload size={16} />
            {t('actions.export')}
          </UnavailableButton>
          <BranchInviteButton code={inviteCode} />
        </>
      }
    >
      <NetworkStats stats={data.stats} />
      <NetworkView data={data} persona={persona} />
    </PageContainer>
  );
}
