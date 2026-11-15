import React from 'react';
import { getTranslations } from 'next-intl/server';
import PageContainer from '@/components/layout/page-container';
import { OverviewStatsCards } from '@/features/overview/components/overview-stats-cards';

export default async function OverViewLayout({
  pie_stats,
  bar_stats
}: {
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
}) {
  const t = await getTranslations('overview');

  return (
    <PageContainer pageTitle={t('pageTitle')} pageDescription={t('pageDescription')}>
      <div className='flex flex-1 flex-col space-y-6'>
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-7'>
          <div className='col-span-1 flex flex-col gap-6 lg:col-span-5'>
            <OverviewStatsCards />
            {bar_stats}
          </div>

          <div className='col-span-1 lg:col-span-2'>{pie_stats}</div>
        </div>
      </div>
    </PageContainer>
  );
}
