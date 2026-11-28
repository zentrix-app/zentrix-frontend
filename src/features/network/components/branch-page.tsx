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
import { BranchStats } from './branch-stats';
import { BranchView } from './branch-view';
import { networkService } from '../service';

interface BranchPageProps {
  persona?: ViewPersona;
}

// F1 "my branch" page: own F2 traders, common R2 deal and referral code
export async function BranchPage({ persona = 'f1' }: BranchPageProps) {
  const [user, authOptions] = await Promise.all([
    getServerAuthUser(),
    getServerAuthRequestOptions()
  ]);
  const tenantId = user?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId = user?.tenantUserId || '10000000-0000-0000-0000-000000000002';

  const [t, data] = await Promise.all([
    getTranslations('network.branch'),
    networkService.getBranchOverview(tenantId, tenantUserId, authOptions)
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
          <BranchInviteButton code={data.referral.code || user?.referralCode || null} />
        </>
      }
    >
      <BranchStats stats={data.stats} />
      <BranchView data={data} persona={persona} />
    </PageContainer>
  );
}
