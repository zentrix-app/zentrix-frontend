import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton } from '@/components/zentrix/primitives';
import { branchMock } from '../data/mock-f1';
import { BranchInviteButton } from './branch-invite-button';
import { BranchStats } from './branch-stats';
import { BranchView } from './branch-view';

// F1 "my branch" page: own F2 traders, common R2 deal and referral code
export async function BranchPage() {
  const t = await getTranslations('network.branch');

  return (
    <PageContainer
      pageEyebrow={t('eyebrow')}
      pageTitle={t('title')}
      pageHeaderAction={
        <>
          <ZButton>
            <Icons.zDownload size={16} />
            {t('actions.export')}
          </ZButton>
          <BranchInviteButton code={branchMock.referral.code} />
        </>
      }
    >
      <BranchStats stats={branchMock.stats} />
      <BranchView data={branchMock} />
    </PageContainer>
  );
}
