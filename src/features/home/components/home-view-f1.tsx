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
import { useHomeOverviewF1 } from '../queries';
import { homeOverviewF1Mock } from '../mock-f1';
import { ActionItems } from './action-items';
import { ActivityFeed } from './activity-feed';
import { CommissionCard } from './commission-card';
import { F1SplitCard } from './f1-split-card';
import { PeriodSwitch } from './period-switch';
import { StatCard } from './stat-card';
import { TopTradersTable } from './top-traders-table';
import { WalletCard } from './wallet-card';

interface HomeViewF1Props {
  persona?: ViewPersona;
}

// F1 sees only their own branch (F1 → F2); nothing about the master IB
export function HomeViewF1({ persona = 'f1' }: HomeViewF1Props) {
  const t = useTranslations('home');
  const { user } = useAppUser();
  const personaMeta = SHELL_PERSONAS[persona] || SHELL_PERSONAS.f1;

  const tenantId = user?.tenantId || personaMeta?.tenantId || ACTIVE_TENANT.id;
  const tenantUserId =
    user?.tenantUserId || personaMeta?.tenantUserId || '10000000-0000-0000-0000-000000000002';

  const { data: remoteData, isLoading } = useHomeOverviewF1(tenantId, tenantUserId);
  const data = remoteData || homeOverviewF1Mock;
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
          label={t('f1.stats.volume')}
          icon={<Icons.zLayers size={16} />}
          value={formatAmount(stats.volumeLots)}
          unit={t('stats.lot')}
          change={formatPercent(stats.volumeChangePct)}
          comparison={comparison}
          series={stats.volumeSeries}
        />
        <StatCard
          label={t('f1.stats.branch')}
          icon={<Icons.zCoins size={16} />}
          value={formatAmount(stats.branchTotal)}
          unit={data.split.currency}
          change={formatPercent(stats.branchChangePct)}
          comparison={comparison}
          series={stats.branchSeries}
        />
        <StatCard
          label={t('f1.stats.traders')}
          icon={<Icons.zUsers size={16} />}
          value={formatAmount(stats.traders, 0)}
          unit={t('f1.stats.tradersActive', { count: stats.tradersActive })}
          change={t('stats.peopleDelta', { count: stats.linkedThisMonth })}
          comparison={t('f1.stats.linkedThisMonth')}
          series={stats.tradersSeries}
        />
        <F1SplitCard data={data.split} />
        <ActionItems items={data.actions} />
        <TopTradersTable traders={data.topTraders} />
        <ActivityFeed items={data.activity} />
      </ZGrid>
    </PageContainer>
  );
}
