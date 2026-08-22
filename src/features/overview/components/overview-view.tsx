'use client';

import React, { useState } from 'react';
import { OverviewHeader } from './overview-header';
import { OverviewStatsCards } from './overview-stats-cards';
import { RevenueTrendChart } from './revenue-trend-chart';
import { ExchangeLeaderboard } from './exchange-leaderboard';
import { RecentTradesFeed } from './recent-trades-feed';
import { QuickActionsCard } from './quick-actions-card';
import { type OverviewPeriod } from '../constants/overview-data';
import { toast } from 'sonner';

interface OverviewViewProps {
  barStats?: React.ReactNode;
  pieStats?: React.ReactNode;
}

export function OverviewView({ barStats, pieStats }: OverviewViewProps) {
  const [period, setPeriod] = useState<OverviewPeriod>('month');
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  React.useEffect(() => {
    setLastUpdated(
      new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      })
    );
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setLastUpdated(
        new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        })
      );
      toast.success('Đã cập nhật dữ liệu tài chính mới nhất!');
    }, 600);
  };

  return (
    <div className='flex flex-1 flex-col space-y-6 w-full animate-in fade-in duration-300'>
      {/* 1. Header with Timeframe Selector and Action Buttons */}
      <OverviewHeader
        period={period}
        onPeriodChange={setPeriod}
        lastUpdated={lastUpdated}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
      />

      {/* 2. Key Performance Metric Summary Cards (4 Cards) */}
      <OverviewStatsCards period={period} />

      {/* 3. Quick Actions & Referral Link Banner */}
      <QuickActionsCard />

      {/* 4. Main Charts Section (Trend Area Chart + Volume Share Donut) */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch'>
        {/* Left: Revenue & Volume Trend Chart */}
        <div className='lg:col-span-8 flex flex-col'>
          <RevenueTrendChart period={period} />
        </div>

        {/* Right: Exchange Volume Market Share Donut Chart */}
        <div className='lg:col-span-4 flex flex-col'>{pieStats}</div>
      </div>

      {/* 5. Performance Bar Chart & Realtime Trades Stream */}
      <div className='grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch'>
        {/* Left: Rebate Rate & Profit Bar Chart */}
        <div className='lg:col-span-7 flex flex-col'>{barStats}</div>

        {/* Right: Live Network Trades Feed */}
        <div className='lg:col-span-5 flex flex-col'>
          <RecentTradesFeed />
        </div>
      </div>

      {/* 6. Exchange Performance Leaderboard */}
      <div className='w-full'>
        <ExchangeLeaderboard />
      </div>
    </div>
  );
}
