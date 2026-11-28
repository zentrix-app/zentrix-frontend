import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { ACTIVE_TENANT } from '@/config/tenant';
import { ZButton } from '@/components/zentrix/primitives';
import { getServerAuthRequestOptions } from '@/lib/services/server-auth';
import { getServerAuthUser } from '@/lib/view-persona.server';
import type { ViewPersona } from '@/lib/view-persona';
import { BranchInviteButton } from './branch-invite-button';
import { NetworkStats } from './network-stats';
import { NetworkView } from './network-view';
import { networkService } from '../service';

interface NetworkOverviewPageProps {
  persona?: ViewPersona;
}

export async function NetworkOverviewPage({ persona = 'f0' }: NetworkOverviewPageProps) {
  const [user, authOptions] = await Promise.all([
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  const tenantId = user?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId = user?.tenantUserId || '10000000-0000-0000-0000-000000000001';
  // Null disables the share action until the real code is known
  const inviteCode = user?.referralCode || null;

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
          <ZButton>
            <Icons.zDownload size={16} />
            {t('actions.export')}
          </ZButton>
          <BranchInviteButton code={inviteCode} />
        </>
      }
    >
      <NetworkStats stats={data.stats} />
      <NetworkView data={data} persona={persona} />
    </PageContainer>
  );
}
