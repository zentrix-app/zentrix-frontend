import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { homeOverviewF2UnlinkedMock } from '../data/mock-f2';
import { ActivityFeed } from './activity-feed';
import { LinkAgentCard } from './link-agent-card';
import { PeriodSwitch } from './period-switch';
import { StatCard } from './stat-card';

// Unlinked F2: trades earn no rebate until an F1 code is entered
export async function HomeViewF2Unlinked() {
  const t = await getTranslations('home');
  const data = homeOverviewF2UnlinkedMock;
  const { greeting } = data;

  return (
    <PageContainer
      pageEyebrow={t('greeting', {
        name: greeting.name,
        weekday: t(`weekdays.${greeting.weekday}`),
        date: greeting.date
      })}
      pageTitle={t('title', { month: greeting.month })}
      pageHeaderAction={<PeriodSwitch />}
    >
      <ZGrid>
        <LinkAgentCard />
        <ActivityFeed items={[]} emptyHint={t('unlinked.activityEmpty')} />
        <StatCard
          label={t('unlinked.volume')}
          icon={<Icons.zLayers size={16} />}
          value={formatAmount(data.volumeLots)}
          unit={t('stats.lot')}
          comparison={t('unlinked.volumeHint', { month: greeting.month })}
          series={data.volumeSeries}
        />
        <StatCard
          label={t('unlinked.rebate')}
          icon={<Icons.zCoins size={16} />}
          value={formatAmount(data.rebate)}
          unit={data.currency}
          comparison={t('unlinked.rebateHint')}
        />
        <StatCard
          label={t('unlinked.available')}
          icon={<Icons.zWallet size={16} />}
          value={formatAmount(data.available)}
          unit={data.currency}
          comparison={t('unlinked.availableHint', {
            amount: formatAmount(data.withdrawnTotal),
            currency: data.currency
          })}
        />
      </ZGrid>
    </PageContainer>
  );
}
