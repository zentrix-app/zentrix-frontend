'use client';

import { useMemo } from 'react';
import { Bar, BarChart, XAxis, Cell } from 'recharts';
import { useTranslations } from 'next-intl';

import { getExchangeMeta, TenantId } from '@/config/tenants.config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { useExchangeProfitStats } from '../api/queries';
import { overviewFallbackAdapter } from '../api/fallback';

const FALLBACK_CHART_DATA = overviewFallbackAdapter.getProfitByExchange();

export function BarGraph() {
  const t = useTranslations('overview');
  const chartConfig = useMemo<ChartConfig>(
    () => ({
      value: {
        label: t('profitPercent')
      },
      binance: {
        label: getExchangeMeta(TenantId.BINANCE).name,
        color: getExchangeMeta(TenantId.BINANCE).chartColor
      },
      bybit: {
        label: getExchangeMeta(TenantId.BYBIT).name,
        color: getExchangeMeta(TenantId.BYBIT).chartColor
      },
      okx: {
        label: getExchangeMeta(TenantId.OKX).name,
        color: getExchangeMeta(TenantId.OKX).chartColor
      },
      bingx: {
        label: getExchangeMeta(TenantId.BINGX).name,
        color: getExchangeMeta(TenantId.BINGX).chartColor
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
        <div className='border border-primary/20 bg-primary/10 text-primary rounded px-2.5 py-0.5 text-xs font-bold font-mono select-none'>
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
