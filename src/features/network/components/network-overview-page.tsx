import { getTranslations } from 'next-intl/server';
import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { getCurrentTenant } from '@/config/current-tenant';
import { ZButton } from '@/components/zentrix/primitives';
import { NetworkStats } from './network-stats';
import { NetworkView } from './network-view';
import { networkService } from '../api/service';

export async function NetworkOverviewPage() {
  const [t, data] = await Promise.all([
    getTranslations('network'),
    networkService.getNetworkOverview()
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
          <ZButton variant='primary'>
            <Icons.zUserPlus size={16} />
            {t('actions.invite')}
          </ZButton>
        </>
      }
    >
      <NetworkStats stats={data.stats} />
      <NetworkView data={data} />
    </PageContainer>
  );
}
