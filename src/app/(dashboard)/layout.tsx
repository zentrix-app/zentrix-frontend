'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { TabNav } from '@/components/dashboard/tab-nav';
import { TimeRangePicker } from '@/components/dashboard/time-range-picker';
import { getDefaultTimeRange } from '@/lib/db/queries';
import { MetricCard } from '@/components/dashboard/metric-card';
import { useState, Suspense } from 'react';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: true,
      retry: 2,
    },
  },
});

const defaultRange = getDefaultTimeRange();

function TimeRangePickerSkeleton() {
  return <div className="h-10 w-[280px] animate-pulse rounded-md bg-muted" />;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [timeRange] = useState(defaultRange);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="min-h-screen bg-background">
          <header className="border-b bg-card">
            <div className="container py-4">
              <div className="flex items-center justify-between mb-4">
                <h1 className="text-2xl font-bold">Zentrix Flow Dashboard</h1>
                <Suspense fallback={<TimeRangePickerSkeleton />}>
                  <TimeRangePicker fromMonth={timeRange.fromMonth} toMonth={timeRange.toMonth} />
                </Suspense>
              </div>
              <TabNav />
            </div>
          </header>

          <main className="container py-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <MetricCard
                title="Total Volume"
                value="215,000"
                trend="+12.5%"
                trendDirection="up"
                unit="lots"
              />
              <MetricCard
                title="Total Rebates"
                value="75,000"
                trend="+8.3%"
                trendDirection="up"
                unit="USDT"
              />
              <MetricCard
                title="Pending Claims"
                value="234"
                trend="-3"
                trendDirection="down"
                unit="claims"
              />
              <MetricCard
                title="Sync Status"
                value="1,890"
                trend="100%"
                trendDirection="up"
                unit="confirmed"
              />
            </div>
            {children}
          </main>
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}