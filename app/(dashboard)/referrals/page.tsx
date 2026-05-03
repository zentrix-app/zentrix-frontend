'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { DataTable } from '@/components/dashboard/data-table';
import { useRebates } from '@/lib/hooks/use-rebates';
import { formatCurrency } from '@/lib/utils/format-currency';
import { formatDate } from '@/lib/utils/date-utils';
import type { Rebate } from '@/types/rebate';

const levelColors = {
  F0: 'success',
  F1: 'info',
  F2: 'default',
} as const;

const statusColors = {
  pending: 'warning',
  approved: 'success',
  rejected: 'error',
  paid: 'info',
} as const;

export default function ReferralsPage() {
  const { rebates, isLoading, error } = useRebates();
  const [filter, setFilter] = useState<'all' | 'F0' | 'F1' | 'F2'>('all');

  const filteredRebates = filter === 'all'
    ? rebates
    : rebates.filter((r) => r.level === filter);

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-50 text-red-700 p-4 rounded-lg">
          {error}
        </div>
      </div>
    );
  }

  const columns = [
    {
      key: 'createdAt',
      label: 'Date',
      render: (item: Rebate) => formatDate(item.createdAt),
    },
    {
      key: 'level',
      label: 'Level',
      render: (item: Rebate) => (
        <Badge variant={levelColors[item.level]}>{item.level}</Badge>
      ),
    },
    {
      key: 'amount',
      label: 'Amount',
      render: (item: Rebate) => formatCurrency(item.amount, item.currency),
    },
    {
      key: 'status',
      label: 'Status',
      render: (item: Rebate) => (
        <Badge variant={statusColors[item.status]}>{item.status}</Badge>
      ),
    },
    {
      key: 'referenceId',
      label: 'Reference',
      render: (item: Rebate) => item.referenceId || '—',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Referrals</h1>
        <p className="text-gray-600">Manage your F0/F1/F2 referral rebates</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>All Referrals</CardTitle>
          <div className="flex gap-2">
            {(['all', 'F0', 'F1', 'F2'] as const).map((f) => (
              <Button
                key={f}
                variant={filter === f ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'All' : f}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={filteredRebates}
              emptyMessage="No rebates found"
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}