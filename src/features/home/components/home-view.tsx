'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZGrid } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent } from '@/lib/format-number';
import { useAppUser } from '@/lib/auth';
import { SHELL_PERSONAS } from '@/components/layout/portal-shell-mock';
import type { ViewPersona } from '@/lib/view-persona';
import { ACTIVE_TENANT } from '@/config/tenant';
import { useHomeOverviewF0 } from '../queries';
import { homeOverviewMock } from '../mock';
import { ActionItems } from './action-items';
import { ActivityFeed } from './activity-feed';
import { CommissionCard } from './commission-card';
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
  const { user } = useAppUser();
  const personaMeta = SHELL_PERSONAS[persona] || SHELL_PERSONAS.f0;

  const tenantId = user?.tenantId || personaMeta?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId =
    user?.tenantUserId || personaMeta?.tenantUserId || '10000000-0000-0000-0000-000000000001';

  const { data: remoteData, isLoading } = useHomeOverviewF0(tenantId, tenantUserId);
  const data = remoteData || homeOverviewMock;
  const { greeting, stats } = data;
  const comparison = t('vsMonth', { month: greeting.previousMonth });

  return (
    <PageContainer
      pageEyebrow={t('greeting', {
        name: user?.name || greeting.name,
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
      <ZGrid className={isLoading && !remoteData ? 'opacity-70 transition-opacity' : undefined}>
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
          change={formatPercent(stats.volumeChangePct)}
          comparison={comparison}
          series={stats.volumeSeries}
        />
        <StatCard
          label={t('stats.paid')}
          icon={<Icons.zCoins size={16} />}
          value={formatAmount(stats.paidTotal)}
          unit={stats.paidCurrency}
          change={formatPercent(stats.paidChangePct)}
          comparison={comparison}
          series={stats.paidSeries}
        />
        <StatCard
          label={t('stats.members')}
          icon={<Icons.zUsers size={16} />}
          value={formatAmount(stats.members, 0)}
          unit={t('stats.membersBreakdown', { f1: stats.f1Count, f2: stats.f2Count })}
          change={t('stats.peopleDelta', { count: stats.membersDelta })}
          comparison={comparison}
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
