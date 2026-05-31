'use client';

import { memo } from 'react';

import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useMetrics } from '../hooks/use-exchange-manager';

interface LeftMetricsProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedNodeId?: string;
  selectedNodeLabel?: string;
  selectedExchangeId: string;
}

export const LeftMetrics = memo(function LeftMetrics({
  tier,
  selectedNodeId,
  selectedNodeLabel,
  selectedExchangeId
}: LeftMetricsProps) {
  const { data, isLoading } = useMetrics(selectedExchangeId, selectedNodeId);

  const formatCurrency = (val?: number) => {
    if (val === undefined) return '$0';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  if (isLoading) {
    return (
      <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl animate-pulse'>
        <CardHeader className='pb-4'>
          <div className='flex justify-between items-center'>
            <div className='h-6 w-32 bg-muted/40 rounded-md animate-pulse' />
            <div className='h-5 w-20 bg-muted/30 rounded-md animate-pulse' />
          </div>
          <div className='h-4 w-48 bg-muted/20 rounded-md mt-2 animate-pulse' />
        </CardHeader>
        <CardContent className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2'>
          <div className='p-4 rounded-xl bg-muted/20 border border-border/50 h-20 animate-pulse' />
          <div className='p-4 rounded-xl bg-muted/20 border border-border/50 h-20 animate-pulse' />
        </CardContent>
      </Card>
    );
  }

  const stats = data?.stats;
  const statsLabel =
    stats?.label ||
    selectedNodeLabel ||
    (tier === 'F0' ? 'Tổng Đại Lý F0' : tier === 'F1' ? 'Đại Lý F1' : 'Cá nhân F2');

  return (
    <div className='space-y-6 w-full animate-in fade-in duration-300'>
      {/* Dynamic Scoped Stats Header */}
      <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden group'>
        <div className='absolute top-0 right-0 p-6 opacity-5 group-hover:scale-105 transition-all duration-500'>
          <Icons.dashboard className='size-24 rotate-12 text-primary' />
        </div>
        <CardHeader className='pb-4'>
          <div className='flex justify-between items-center'>
            <CardTitle className='text-xl font-black text-foreground'>{statsLabel}</CardTitle>
            <Badge
              variant='outline'
              className='bg-primary/5 text-primary border-primary/20 text-[10px] font-bold tracking-wider rounded-md'
            >
              SÀN: {selectedExchangeId.toUpperCase()}
            </Badge>
          </div>
          <CardDescription className='text-xs text-muted-foreground'>
            Thông số báo cáo chi tiết được đồng bộ thời gian thực từ sàn.
          </CardDescription>
        </CardHeader>
        <CardContent className='grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2'>
          <div className='p-4 rounded-xl bg-muted/20 border border-border/50 space-y-1.5 transition-all duration-300 hover:bg-muted/30'>
            <span className='text-[10px] text-muted-foreground uppercase font-bold tracking-wider'>
              Volume tích lũy
            </span>
            <h3 className='text-2xl font-black font-mono text-foreground'>
              {formatCurrency(stats?.volume)}
            </h3>
          </div>
          <div className='p-4 rounded-xl bg-muted/20 border border-border/50 space-y-1.5 transition-all duration-300 hover:bg-muted/30'>
            <span className='text-[10px] text-muted-foreground uppercase font-bold tracking-wider'>
              {tier === 'F2' || selectedNodeId?.startsWith('F2')
                ? 'Rebate nhận được'
                : 'Lợi nhuận ròng'}
            </span>
            <h3 className='text-2xl font-black font-mono text-primary'>
              {formatCurrency(stats?.rebate)}
            </h3>
          </div>
        </CardContent>
      </Card>
    </div>
  );
});
