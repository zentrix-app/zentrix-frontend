'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FlowSankey } from '@/components/flow/flow-sankey';
import { TierBadge } from '@/components/flow/tier-badge';
import { useFlowData } from '@/lib/hooks/use-flow-data';
import { getDefaultTimeRange } from '@/lib/db/queries';
import { Skeleton } from '@/components/ui/skeleton';

export default function FlowPage() {
  const defaultRange = getDefaultTimeRange();
  const { data, isLoading } = useFlowData({
    fromMonth: defaultRange.fromMonth,
    toMonth: defaultRange.toMonth,
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </>
        ) : (
          data?.nodes
            .filter((n) => n.type !== 'broker')
            .map((node) => (
              <Card key={node.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    {node.name}
                    <TierBadge tier={node.type as 'f0' | 'f1' | 'f2'} />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    ${node.totalRebate?.toLocaleString() ?? '0'}
                  </div>
                  <p className="text-xs text-muted-foreground">Total Rebate</p>
                </CardContent>
              </Card>
            ))
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rebate Distribution Flow</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-96 w-full" />
          ) : (
            <FlowSankey data={data!} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}