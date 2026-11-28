'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import PageContainer from '@/components/layout/page-container';
import { ZButton, ZGrid } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent } from '@/lib/format-number';
import type { ViewPersona } from '@/lib/view-persona';
import { useHomeViewer } from '../hooks';
import { useHomeOverviewF1 } from '../queries';
import { ActionItems } from './action-items';
import { ActivityFeed } from './activity-feed';
import { CommissionCard } from './commission-card';
import { F1SplitCard } from './f1-split-card';
import { HomeErrorState } from './home-error-state';
import { HomeSkeleton } from './home-skeleton';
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
  const viewer = useHomeViewer(persona);
  const { data, isError, refetch } = useHomeOverviewF1(viewer.tenantId, viewer.tenantUserId);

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
          label={t('f1.stats.volume')}
          icon={<Icons.zLayers size={16} />}
          value={formatAmount(stats.volumeLots)}
          unit={t('stats.lot')}
          change={stats.volumeChangePct === null ? undefined : formatPercent(stats.volumeChangePct)}
          comparison={stats.volumeChangePct === null ? undefined : comparison}
          series={stats.volumeSeries}
        />
        <StatCard
          label={t('f1.stats.branch')}
          icon={<Icons.zCoins size={16} />}
          value={formatAmount(stats.branchTotal)}
          unit={data.split.currency}
          change={stats.branchChangePct === null ? undefined : formatPercent(stats.branchChangePct)}
          comparison={stats.branchChangePct === null ? undefined : comparison}
          series={stats.branchSeries}
        />
        <StatCard
          label={t('f1.stats.traders')}
          icon={<Icons.zUsers size={16} />}
          value={formatAmount(stats.traders, 0)}
          unit={
            stats.tradersActive === null
              ? ''
              : t('f1.stats.tradersActive', { count: stats.tradersActive })
          }
          change={
            stats.linkedThisMonth === null
              ? undefined
              : t('stats.peopleDelta', { count: stats.linkedThisMonth })
          }
          comparison={stats.linkedThisMonth === null ? undefined : t('f1.stats.linkedThisMonth')}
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
