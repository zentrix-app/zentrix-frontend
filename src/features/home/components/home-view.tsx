'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZGrid } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { ViewPersona } from '@/lib/view-persona';
import { useHomeViewer } from '../hooks';
import { useHomeOverviewF0 } from '../queries';
import { ActionItems } from './action-items';
import { ActivityFeed } from './activity-feed';
import { CommissionCard } from './commission-card';
import { HomeErrorState } from './home-error-state';
import { HomeSkeleton } from './home-skeleton';
import { PeriodSwitch } from './period-switch';
import { SplitCard } from './split-card';
import { StatCard } from './stat-card';
import { TopAgentsTable } from './top-agents-table';
import { WalletCard } from './wallet-card';

interface HomeViewProps {
  persona?: ViewPersona;
}

export function HomeView({ persona = 'f0' }: HomeViewProps) {
  const t = useTranslations('home');
  const viewer = useHomeViewer(persona);
  const { data, isError, refetch } = useHomeOverviewF0(viewer.tenantId, viewer.tenantUserId);

  if (isError) return <HomeErrorState onRetry={() => void refetch()} />;
  if (!data) return <HomeSkeleton />;

  const { greeting, stats } = data;
  const comparison = t('vsMonth', { month: greeting.previousMonth });

  return (
    <PageContainer
      pageEyebrow={t('greeting', {
        name: viewer.name || greeting.name,
        weekday: t(`weekdays.${greeting.weekday}`),
        date: greeting.date
      })}
      pageTitle={t('title', { month: greeting.month })}
      pageHeaderAction={
        <>
          <PeriodSwitch />
          <ZButton>
            <Icons.zDownload size={16} />
            {t('exportReport')}
          </ZButton>
        </>
      }
    >
      <ZGrid>
        <CommissionCard
          data={data.commission}
          month={greeting.month}
          previousMonth={greeting.previousMonth}
        />
        <WalletCard data={data.wallet} />
        <StatCard
          label={t('stats.volume')}
          icon={<Icons.zLayers size={16} />}
          value={formatAmount(stats.volumeLots)}
          unit={t('stats.lot')}
          change={stats.volumeChangePct === null ? undefined : formatPercent(stats.volumeChangePct)}
          comparison={stats.volumeChangePct === null ? undefined : comparison}
          series={stats.volumeSeries}
        />
        <StatCard
          label={t('stats.paid')}
          icon={<Icons.zCoins size={16} />}
          value={formatAmount(stats.paidTotal)}
          unit={stats.paidCurrency}
          change={stats.paidChangePct === null ? undefined : formatPercent(stats.paidChangePct)}
          comparison={stats.paidChangePct === null ? undefined : comparison}
          series={stats.paidSeries}
        />
        <StatCard
          label={t('stats.members')}
          icon={<Icons.zUsers size={16} />}
          value={formatAmount(stats.members, 0)}
          unit={t('stats.membersBreakdown', { f1: stats.f1Count, f2: stats.f2Count })}
          change={
            stats.membersDelta === null
              ? undefined
              : t('stats.peopleDelta', { count: stats.membersDelta })
          }
          comparison={stats.membersDelta === null ? undefined : comparison}
          series={stats.membersSeries}
        />
        <SplitCard data={data.split} />
        <ActionItems items={data.actions} />
        <TopAgentsTable agents={data.topAgents} />
        <ActivityFeed items={data.activity} />
      </ZGrid>
    </PageContainer>
  );
}
