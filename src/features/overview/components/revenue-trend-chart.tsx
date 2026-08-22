'use client';

import React, { useState, useMemo } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { VOLUME_TREND_DATA, type OverviewPeriod } from '../constants/overview-data';
import { useTranslations } from 'next-intl';

interface RevenueTrendChartProps {
  period: OverviewPeriod;
}

type MetricMode = 'volume' | 'commission' | 'both';

function formatNumber(val: number) {
  if (val >= 1_000_000) {
    return `$${(val / 1_000_000).toFixed(1)}M`;
  }
  if (val >= 1_000) {
    return `$${(val / 1_000).toFixed(0)}k`;
  }
  return `$${val}`;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{ payload: (typeof VOLUME_TREND_DATA)['month'][number] }>;
}

function RevenueTrendTooltip({ active, payload }: TooltipProps) {
  const t = useTranslations('overview.trendChart');

  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className='rounded-2xl border border-border/80 bg-background/95 p-4 shadow-2xl backdrop-blur-xl text-xs space-y-2.5 min-w-[220px]'>
        <div className='font-black text-foreground border-b border-border/40 pb-2 flex items-center justify-between'>
          <span className='text-sm'>{d.label}</span>
          <span className='text-[10px] text-muted-foreground font-mono bg-muted/40 px-2 py-0.5 rounded'>
            {t('tradesMatched', { count: d.tradesCount.toLocaleString() })}
          </span>
        </div>
        <div className='space-y-2 font-medium'>
          <div className='flex items-center justify-between'>
            <span className='flex items-center gap-1.5 text-muted-foreground'>
              <span className='size-2.5 rounded-full bg-amber-500 shadow-sm'></span>
              {t('legendVolume')}:
            </span>
            <span className='font-black font-mono text-amber-400'>
              ${d.volume.toLocaleString()}
            </span>
          </div>
          <div className='flex items-center justify-between'>
            <span className='flex items-center gap-1.5 text-muted-foreground'>
              <span className='size-2.5 rounded-full bg-cyan-400 shadow-sm'></span>
              {t('legendRebate')}:
            </span>
            <span className='font-black font-mono text-cyan-400'>
              ${d.commissionGross.toLocaleString()}
            </span>
          </div>
          <div className='flex items-center justify-between border-t border-border/30 pt-1.5'>
            <span className='flex items-center gap-1.5 text-emerald-400 font-bold'>
              <span className='size-2.5 rounded-full bg-emerald-500 shadow-sm'></span>
              {t('legendNet')}:
            </span>
            <span className='font-black font-mono text-emerald-400 text-sm'>
              +${d.commissionNet.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export function RevenueTrendChart({ period }: RevenueTrendChartProps) {
  const t = useTranslations('overview.trendChart');
  const [metricMode, setMetricMode] = useState<MetricMode>('both');
  const data = VOLUME_TREND_DATA[period] || VOLUME_TREND_DATA.month;

  // Calculate Quick Stats for Peak and Average
  const peakVolume = useMemo(() => Math.max(...data.map((d) => d.volume)), [data]);
  const totalVolumeInPeriod = useMemo(
    () => data.reduce((acc, curr) => acc + curr.volume, 0),
    [data]
  );
  const avgVolume = useMemo(
    () => Math.round(totalVolumeInPeriod / (data.length || 1)),
    [data, totalVolumeInPeriod]
  );
  const totalTrades = useMemo(() => data.reduce((acc, curr) => acc + curr.tradesCount, 0), [data]);

  return (
    <Card className='flex flex-col bg-card/40 border border-border/50 p-5 rounded-2xl shadow-xl backdrop-blur-md hover:border-border/80 transition-all duration-200 select-none'>
      {/* Header */}
      <CardHeader className='pb-4 pt-1 px-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/20'>
        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2'>
            <div className='p-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20'>
              <Icons.trendingUp className='size-4' />
            </div>
            <CardTitle className='text-base font-black tracking-tight text-foreground'>
              {t('title')}
            </CardTitle>
          </div>
          <CardDescription className='text-xs text-muted-foreground'>
            {t('subtitle')}
          </CardDescription>
        </div>

        {/* View mode toggle */}
        <div className='flex items-center bg-muted/40 p-1 rounded-xl border border-border/40 text-xs font-bold'>
          <button
            onClick={() => setMetricMode('both')}
            className={`px-3 py-1 rounded-lg transition-all ${
              metricMode === 'both'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('toggleAll')}
          </button>
          <button
            onClick={() => setMetricMode('volume')}
            className={`px-3 py-1 rounded-lg transition-all ${
              metricMode === 'volume'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('toggleVolume')}
          </button>
          <button
            onClick={() => setMetricMode('commission')}
            className={`px-3 py-1 rounded-lg transition-all ${
              metricMode === 'commission'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {t('toggleCommission')}
          </button>
        </div>
      </CardHeader>

      {/* Quick Stats Banner inside Chart */}
      <div className='grid grid-cols-3 gap-2 px-1 pt-4 pb-2 border-b border-border/10'>
        <div className='bg-muted/20 border border-border/30 p-2.5 rounded-xl'>
          <span className='text-[9px] font-black uppercase tracking-wider text-muted-foreground block'>
            {t('peakVolume')}
          </span>
          <span className='text-sm sm:text-base font-black font-mono text-amber-400 mt-0.5 block'>
            {formatNumber(peakVolume)}
          </span>
        </div>

        <div className='bg-muted/20 border border-border/30 p-2.5 rounded-xl'>
          <span className='text-[9px] font-black uppercase tracking-wider text-muted-foreground block'>
            {t('avgVolume')}
          </span>
          <span className='text-sm sm:text-base font-black font-mono text-foreground mt-0.5 block'>
            {formatNumber(avgVolume)}
          </span>
        </div>

        <div className='bg-muted/20 border border-border/30 p-2.5 rounded-xl'>
          <span className='text-[9px] font-black uppercase tracking-wider text-muted-foreground block'>
            {t('totalTrades')}
          </span>
          <span className='text-sm sm:text-base font-black font-mono text-emerald-400 mt-0.5 block'>
            {totalTrades.toLocaleString()}
          </span>
        </div>
      </div>

      <CardContent className='flex-1 pb-1 pt-4 px-1'>
        <div className='w-full h-[260px] sm:h-[300px]'>
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <defs>
                {/* Volume Gradient (Amber/Gold) */}
                <linearGradient id='volumeGradient' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='5%' stopColor='#F59E0B' stopOpacity={0.35} />
                  <stop offset='95%' stopColor='#F59E0B' stopOpacity={0.0} />
                </linearGradient>

                {/* Net Commission Gradient (Primary Green/Emerald) */}
                <linearGradient id='commissionNetGradient' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='5%' stopColor='#10B981' stopOpacity={0.45} />
                  <stop offset='95%' stopColor='#10B981' stopOpacity={0.0} />
                </linearGradient>

                {/* Gross Rebate Gradient (Cyan/Blue) */}
                <linearGradient id='commissionGrossGradient' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='5%' stopColor='#06B6D4' stopOpacity={0.25} />
                  <stop offset='95%' stopColor='#06B6D4' stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray='3 3'
                stroke='rgba(255,255,255,0.06)'
                vertical={false}
              />

              <XAxis
                dataKey='date'
                axisLine={false}
                tickLine={false}
                tickMargin={10}
                className='text-[11px] font-bold text-muted-foreground'
              />

              <YAxis
                yAxisId='left'
                axisLine={false}
                tickLine={false}
                tickFormatter={formatNumber}
                className='text-[10px] font-mono text-muted-foreground'
                width={50}
              />

              {(metricMode === 'both' || metricMode === 'commission') && (
                <YAxis
                  yAxisId='right'
                  orientation='right'
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={formatNumber}
                  className='text-[10px] font-mono text-emerald-400'
                  width={50}
                />
              )}

              <Tooltip content={<RevenueTrendTooltip />} />

              {/* Area 1: Volume */}
              {(metricMode === 'both' || metricMode === 'volume') && (
                <Area
                  yAxisId='left'
                  type='monotone'
                  dataKey='volume'
                  stroke='#F59E0B'
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill='url(#volumeGradient)'
                  name='Volume'
                />
              )}

              {/* Area 2: Gross Rebate */}
              {(metricMode === 'both' || metricMode === 'commission') && (
                <Area
                  yAxisId='right'
                  type='monotone'
                  dataKey='commissionGross'
                  stroke='#06B6D4'
                  strokeWidth={2}
                  fillOpacity={1}
                  fill='url(#commissionGrossGradient)'
                  name='Rebate Sàn'
                />
              )}

              {/* Area 3: Net Commission */}
              {(metricMode === 'both' || metricMode === 'commission') && (
                <Area
                  yAxisId='right'
                  type='monotone'
                  dataKey='commissionNet'
                  stroke='#10B981'
                  strokeWidth={3}
                  fillOpacity={1}
                  fill='url(#commissionNetGradient)'
                  name='Hoa Hồng Net'
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Chart Legend */}
        <div className='flex flex-wrap items-center justify-center gap-5 pt-3 border-t border-border/20 text-xs font-bold'>
          <div className='flex items-center gap-2'>
            <span className='size-2.5 rounded-full bg-amber-500 shadow-sm'></span>
            <span className='text-muted-foreground'>{t('legendVolume')}</span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='size-2.5 rounded-full bg-cyan-400 shadow-sm'></span>
            <span className='text-muted-foreground'>{t('legendRebate')}</span>
          </div>
          <div className='flex items-center gap-2'>
            <span className='size-2.5 rounded-full bg-emerald-500 shadow-sm'></span>
            <span className='text-emerald-400'>{t('legendNet')}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
