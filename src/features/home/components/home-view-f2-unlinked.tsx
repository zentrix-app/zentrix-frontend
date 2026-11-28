'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZGrid } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import type { ViewPersona } from '@/lib/view-persona';
import { useHomeViewer } from '../hooks';
import { useHomeOverviewF2Unlinked } from '../queries';
import { ActivityFeed } from './activity-feed';
import { HomeErrorState } from './home-error-state';
import { HomeSkeleton } from './home-skeleton';
import { LinkAgentCard } from './link-agent-card';
import { PeriodSwitch } from './period-switch';
import { StatCard } from './stat-card';

interface HomeViewF2UnlinkedProps {
  persona?: ViewPersona;
}

// Unlinked F2: trades earn no rebate until an F1 code is entered
export function HomeViewF2Unlinked({ persona = 'f2-unlinked' }: HomeViewF2UnlinkedProps) {
  const t = useTranslations('home');
  const viewer = useHomeViewer(persona);
  const { data, isError, refetch } = useHomeOverviewF2Unlinked(
    viewer.tenantId,
    viewer.tenantUserId
  );

  if (isError) return <HomeErrorState onRetry={() => void refetch()} />;
  if (!data) return <HomeSkeleton />;

  const { greeting } = data;

  return (
    <PageContainer
      pageEyebrow={t('greeting', {
        name: viewer.name || greeting.name,
        weekday: t(`weekdays.${greeting.weekday}`),
        date: greeting.date
      })}
      pageTitle={t('title', { month: greeting.month })}
      pageHeaderAction={<PeriodSwitch />}
    >
      <ZGrid>
        <LinkAgentCard tenantId={viewer.tenantId} tenantUserId={viewer.tenantUserId} />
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
