import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { UnavailableButton } from '@/components/zentrix/unavailable-button';
import type { ViewPersona } from '@/lib/view-persona';
import { BranchReferralButton } from './branch-referral-button';
import { BranchStats } from './branch-stats';
import { BranchView } from './branch-view';
import { getNetworkViewer } from '../server/network-viewer';
import { networkService } from '../service';

interface BranchPageProps {
  persona?: ViewPersona;
}

// F1 "my branch" page: own F2 traders, common R2 deal and referral code
export async function BranchPage({ persona = 'f1' }: BranchPageProps) {
  const { user, tenantId, tenantUserId, authOptions } = await getNetworkViewer();

  const [t, data] = await Promise.all([
    getTranslations('network.branch'),
    networkService.getBranchOverview(tenantId, tenantUserId, authOptions)
  ]);
  const tenant = getCurrentTenant();
  const referralCode = data.referral.code || user.referralCode || null;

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
          <BranchReferralButton code={referralCode} />
        </>
      }
    >
      <BranchStats stats={data.stats} linkedThisMonth={data.referral.linkedThisMonth} />
      <BranchView data={data} persona={persona} />
    </PageContainer>
  );
}
