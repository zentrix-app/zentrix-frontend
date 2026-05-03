'use client';

import { StatsCard } from '@/components/dashboard/stats-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useDashboardStats } from '@/lib/hooks/use-dashboard-stats';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/utils/format-currency';

export default function DashboardPage() {
  const { stats, isLoading, error } = useDashboardStats();

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-danger/10 text-danger p-4 rounded-lg">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Dashboard</h1>
        <p className="text-text-muted">Welcome back to Zentrix CRM</p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32 mb-2" />
                <Skeleton className="h-3 w-16" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : stats && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatsCard
              title="Total Earnings"
              value={formatCurrency(stats.totalEarnings)}
              icon={<span>💰</span>}
              description="All time earnings"
            />
            <StatsCard
              title="Pending Rebates"
              value={formatCurrency(stats.pendingRebates)}
              icon={<span>⏳</span>}
              description="Awaiting approval"
            />
            <StatsCard
              title="F0 Referrals"
              value={stats.f0Count}
              icon={<span>👤</span>}
              description="Direct referrals"
            />
            <StatsCard
              title="Total Referrals"
              value={stats.totalReferrals}
              icon={<span>👥</span>}
              description="All referral levels"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Referral Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-muted">F0 (Direct)</span>
                  <Badge variant="success">{stats.f0Count}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-muted">F1 (Level 1)</span>
                  <Badge variant="info">{stats.f1Count}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-muted">F2 (Level 2)</span>
                  <Badge variant="default">{stats.f2Count}</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-muted">Total Referrals</span>
                  <span className="font-medium text-text">{stats.totalReferrals}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-muted">Total Earnings</span>
                  <span className="font-medium text-text">{formatCurrency(stats.totalEarnings)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-text-muted">Pending</span>
                  <span className="font-medium text-text">{formatCurrency(stats.pendingRebates)}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}