import React from 'react';
import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import {
  OverviewMetricCard,
  type OverviewMetricCardProps
} from '@/features/overview/components/overview-metric-card';

const OVERVIEW_METRICS: OverviewMetricCardProps[] = [
  {
    title: 'TỔNG VOLUME GIAO DỊCH',
    value: '$3,030,400',
    icon: <Icons.trendingUp className='h-5 w-5' />,
    footer: <span className='text-emerald-500'>↗ +18.4% so với tháng trước</span>
  },
  {
    title: 'LỢI NHUẬN SÀN THỰC TẾ',
    value: '$141,316',
    icon: <Icons.badgeCheck className='h-5 w-5' />,
    footer: <span className='text-emerald-500'>↗ +12.1% so với tháng trước</span>
  },
  {
    title: 'HOA HỒNG F0 TÍCH LŨY',
    value: '$81,342',
    icon: <Icons.wallet className='h-5 w-5' />,
    footer: (
      <span className='flex items-center gap-1.5 text-emerald-500'>
        <Icons.stack2 className='h-3.5 w-3.5 text-emerald-500' strokeWidth={2.5} />
        Thu nhập ròng giữ lại
      </span>
    )
  },
  {
    title: 'ĐẠI LÝ VÀ TRADER (F1/F2)',
    value: (
      <span className='flex items-baseline gap-1'>
        50
        <span className='text-[13px] font-bold text-muted-foreground lowercase'>thành viên</span>
      </span>
    ),
    icon: <Icons.teams className='h-5 w-5' />,
    footer: (
      <span className='text-muted-foreground'>
        F1: <span className='text-emerald-500 font-extrabold'>11</span> • F2:{' '}
        <span className='text-emerald-500 font-extrabold'>39</span>
      </span>
    )
  }
];

export default function OverViewLayout({
  pie_stats,
  bar_stats
}: {
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
}) {
  return (
    <PageContainer
      pageTitle='Thống Kê'
      pageDescription='Tổng quan hiệu suất giao dịch và hoa hồng đối tác'
    >
      <div className='flex flex-1 flex-col space-y-6'>
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-7'>
          <div className='col-span-1 flex flex-col gap-6 lg:col-span-5'>
            <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              {OVERVIEW_METRICS.map((metric) => (
                <OverviewMetricCard key={metric.title} {...metric} />
              ))}
            </div>

            {bar_stats}
          </div>

          <div className='col-span-1 lg:col-span-2'>{pie_stats}</div>
        </div>
      </div>
    </PageContainer>
  );
}
