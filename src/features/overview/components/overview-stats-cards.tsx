'use client';

import React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { formatCurrency } from '@/lib/utils';
import { useOverviewMetrics } from '../api/queries';
import { OverviewMetricCard } from './overview-metric-card';

export function OverviewStatsCards() {
  const t = useTranslations('overview');
  const { data: metrics } = useOverviewMetrics();

  const totalVolume = metrics?.totalVolume ?? 3030400;
  const volumeChange = metrics?.totalVolumeChangePercent ?? 18.4;
  const actualProfit = metrics?.actualProfit ?? 141316;
  const profitChange = metrics?.actualProfitChangePercent ?? 12.1;
  const accumulatedF0 = metrics?.accumulatedCommissionF0 ?? 81342;
  const f1Count = metrics?.f1MembersCount ?? 11;
  const f2Count = metrics?.f2MembersCount ?? 39;
  const totalMembers = f1Count + f2Count;

  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      {/* 1. Total Volume */}
      <OverviewMetricCard
        title={t('totalVolume')}
        value={formatCurrency(totalVolume)}
        icon={<Icons.trendingUp className='h-5 w-5' />}
        footer={
          <span className='text-emerald-500'>
            ↗ +{volumeChange}% {t('vsLastMonth')}
          </span>
        }
      />

      {/* 2. Actual Profit */}
      <OverviewMetricCard
        title={t('actualProfit')}
        value={formatCurrency(actualProfit)}
        icon={<Icons.badgeCheck className='h-5 w-5' />}
        footer={
          <span className='text-emerald-500'>
            ↗ +{profitChange}% {t('vsLastMonth')}
          </span>
        }
      />

      {/* 3. F0 Commission */}
      <OverviewMetricCard
        title={t('f0Commission')}
        value={formatCurrency(accumulatedF0)}
        icon={<Icons.wallet className='h-5 w-5' />}
        footer={
          <span className='flex items-center gap-1.5 text-emerald-500'>
            <Icons.stack2 className='h-3.5 w-3.5 text-emerald-500' strokeWidth={2.5} />
            {t('retainedIncome')}
          </span>
        }
      />

      {/* 4. Affiliates and Traders */}
      <OverviewMetricCard
        title={t('membersTitle')}
        value={
          <span className='flex items-baseline gap-1'>
            {totalMembers}
            <span className='text-[13px] font-bold text-muted-foreground lowercase'>
              {t('members')}
            </span>
          </span>
        }
        icon={<Icons.teams className='h-5 w-5' />}
        footer={
          <span className='text-muted-foreground'>
            F1: <span className='text-emerald-500 font-extrabold'>{f1Count}</span> • F2:{' '}
            <span className='text-emerald-500 font-extrabold'>{f2Count}</span>
          </span>
        }
      />
    </div>
  );
}
