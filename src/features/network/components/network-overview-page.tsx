import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { ZButton } from '@/components/zentrix/primitives';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import type { ViewPersona } from '@/lib/view-persona';
import { BranchInviteButton } from './branch-invite-button';
import { NetworkStats } from './network-stats';
import { NetworkView } from './network-view';
import { networkService } from '../service';

interface NetworkOverviewPageProps {
  persona?: ViewPersona;
}

export async function NetworkOverviewPage({ persona = 'f0' }: NetworkOverviewPageProps) {
  const personaMeta = SHELL_PERSONAS[persona] || SHELL_PERSONAS.f0;
  const [t, data] = await Promise.all([
    getTranslations('network'),
    networkService.getNetworkOverview(personaMeta.tenantId, personaMeta.tenantUserId)
  ]);
  const tenant = getCurrentTenant();
  const inviteCode = personaMeta.referral.kind === 'own' ? personaMeta.referral.code : 'MINH888';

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
