'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PendingBalanceTable } from '@/components/balances/pending-balance-table';
import { usePendingBalances } from '@/lib/hooks/use-pending-balances';
import { Skeleton } from '@/components/ui/skeleton';

export default function BalancesPage() {
  const { data: balances, isLoading } = usePendingBalances({});

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pending Balances</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <PendingBalanceTable balances={balances ?? []} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}