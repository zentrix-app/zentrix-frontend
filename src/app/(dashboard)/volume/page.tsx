'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { VolumeBarChart } from '@/components/volume/volume-bar-chart';
import { VolumeTable } from '@/components/volume/volume-table';
import { useVolumeData } from '@/lib/hooks/use-volume-data';
import { getDefaultTimeRange } from '@/lib/db/queries';
import { Skeleton } from '@/components/ui/skeleton';

export default function VolumePage() {
  const defaultRange = getDefaultTimeRange();
  const { data, isLoading } = useVolumeData({
    fromMonth: defaultRange.fromMonth,
    toMonth: defaultRange.toMonth,
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Volume by Period</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-80 w-full" />
          ) : (
            <VolumeBarChart data={data!} />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Volume Details</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <VolumeTable data={data!} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}