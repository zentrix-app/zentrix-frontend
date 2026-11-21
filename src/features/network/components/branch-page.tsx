import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { ZButton } from '@/components/zentrix/primitives';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import type { ViewPersona } from '@/lib/view-persona';
import { BranchInviteButton } from './branch-invite-button';
import { BranchStats } from './branch-stats';
import { BranchView } from './branch-view';
import { networkService } from '../service';

interface BranchPageProps {
  persona?: ViewPersona;
}

// F1 "my branch" page: own F2 traders, common R2 deal and referral code
export async function BranchPage({ persona = 'f1' }: BranchPageProps) {
  const personaMeta = SHELL_PERSONAS[persona] || SHELL_PERSONAS.f1;
  const [t, data] = await Promise.all([
    getTranslations('network.branch'),
    networkService.getBranchOverview(personaMeta.tenantId, personaMeta.tenantUserId)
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
          <BranchInviteButton code={data.referral.code} />
        </>
      }
    >
      <BranchStats stats={data.stats} />
      <BranchView data={data} persona={persona} />
    </PageContainer>
  );
}
