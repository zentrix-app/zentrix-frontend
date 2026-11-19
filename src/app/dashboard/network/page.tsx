import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { BranchPage } from '@/features/network/components/branch-page';
import { NetworkStats } from '@/features/network/components/network-stats';
import { NetworkView } from '@/features/network/components/network-view';
import { networkMock } from '@/features/network/data/mock';
import { tierOfPersona } from '@/lib/view-persona';
import { getViewPersona } from '@/lib/view-persona.server';

export async function generateMetadata(): Promise<Metadata> {
  const tier = tierOfPersona(await getViewPersona());
  const t = await getTranslations(tier === 'F1' ? 'network.branch.metadata' : 'network.metadata');
  return {
    title: t('title'),
    description: t('description')
  };
}

export default async function NetworkPage() {
  const tier = tierOfPersona(await getViewPersona());
  // Traders have no tree page
  if (tier === 'F2') redirect(ROUTES.DASHBOARD.OVERVIEW);
  if (tier === 'F1') return <BranchPage />;

  const t = await getTranslations('network');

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
          <ZButton variant='primary'>
            <Icons.zUserPlus size={16} />
            {t('actions.invite')}
          </ZButton>
        </>
      }
    >
      <NetworkStats stats={networkMock.stats} />
      <NetworkView data={networkMock} />
    </PageContainer>
  );
}
