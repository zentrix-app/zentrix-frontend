'use client';

import { useMemo } from 'react';
import { Bar, BarChart, XAxis, Cell } from 'recharts';
import { useTranslations } from 'next-intl';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { useExchangeProfitStats } from '../api/queries';

const FALLBACK_CHART_DATA = [
  { name: 'Binance', value: 100, fill: '#F3BA2F' },
  { name: 'Bybit', value: 55, fill: '#FF9900' },
  { name: 'OKX', value: 0, fill: '#3E4149' },
  { name: 'BingX', value: 25, fill: '#6366F1' }
];

export function BarGraph() {
  const t = useTranslations('overview');
  const chartConfig = useMemo<ChartConfig>(
    () => ({
      value: {
        label: t('profitPercent')
      },
      binance: {
        label: 'Binance',
        color: '#F3BA2F'
      },
      bybit: {
        label: 'Bybit',
        color: '#FF9900'
      },
      okx: {
        label: 'OKX',
        color: '#3E4149'
      },
      bingx: {
        label: 'BingX',
        color: '#6366F1'
      }
    }),
    [t]
  );

  const { data: serverData } = useExchangeProfitStats();
  const chartData = serverData && serverData.length > 0 ? serverData : FALLBACK_CHART_DATA;

  return (
    <Card className='flex flex-col bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none h-full'>
      <CardHeader className='pb-6 pt-1 px-1 flex flex-row items-start justify-between gap-1'>
        <div className='flex flex-col gap-1'>
          <CardTitle className='text-lg font-extrabold tracking-tight text-foreground'>
            {t('profitChartTitle')}
          </CardTitle>
          <CardDescription className='text-xs font-semibold text-muted-foreground'>
            {t('profitChartDesc')}
          </CardDescription>
        </div>
        <div className='border border-emerald-500/20 bg-emerald-500/10 text-emerald-500 rounded px-2.5 py-0.5 text-xs font-bold font-mono select-none'>
          USD
        </div>
      </CardHeader>
      <CardContent className='flex-1 pb-2 pt-2 px-1 flex items-end justify-center'>
        <ChartContainer config={chartConfig} className='w-full aspect-[4/3] max-h-[300px]'>
          <BarChart
            data={chartData}
            margin={{ top: 10, right: 10, left: 10, bottom: 0 }}
            barSize={40}
          >
            <XAxis
              dataKey='name'
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              className='text-xs font-bold text-muted-foreground'
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
            <Bar
              dataKey='value'
              radius={[12, 12, 12, 12]}
              background={{
                fill: 'rgba(255,255,255,0.03)',
                radius: 12,
                stroke: 'rgba(255,255,255,0.05)',
                strokeWidth: 1
              }}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Bar>
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
