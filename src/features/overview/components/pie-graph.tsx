'use client';

import { Pie, PieChart, Cell } from 'recharts';
import { useTranslations } from 'next-intl';

import { getExchangeMeta, TenantId } from '@/config/tenants.config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { useExchangeVolumeStats } from '../api/queries';
import { overviewFallbackAdapter } from '../api/fallback';

const FALLBACK_CHART_DATA = overviewFallbackAdapter.getVolumeByExchange();

const chartConfig = {
  volume: {
    label: 'Volume'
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
} satisfies ChartConfig;

export function PieGraph() {
  const t = useTranslations('overview');
  const { data: serverData } = useExchangeVolumeStats();
  const chartData = serverData && serverData.length > 0 ? serverData : FALLBACK_CHART_DATA;

  // Calculate percentages dynamically
  const totalVolume = chartData.reduce((acc, curr) => acc + curr.volume, 0);

  const stats = chartData.map((item) => ({
    name: item.exchange.charAt(0).toUpperCase() + item.exchange.slice(1),
    pct: totalVolume > 0 ? Math.round((item.volume / totalVolume) * 100) : 0,
    color: item.fill,
    val: `$${(item.volume / 1000).toFixed(0)}K`
  }));

  return (
    <Card className='flex h-full flex-col bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none'>
      <CardHeader className='pb-0 pt-1 px-1 flex flex-col items-start gap-1'>
        <CardTitle className='text-lg font-extrabold tracking-tight text-foreground'>
          {t('volumeChartTitle')}
        </CardTitle>
        <CardDescription className='text-xs font-semibold text-muted-foreground'>
          {t('volumeChartDesc')}
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col flex-1 pb-2 pt-6 px-1 justify-between'>
        <div className='relative mx-auto aspect-square w-full max-h-[180px] flex items-center justify-center'>
          <ChartContainer config={chartConfig} className='mx-auto aspect-square w-full h-full'>
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent nameKey='volume' hideLabel />} />
              <Pie
                data={chartData}
                dataKey='volume'
                nameKey='exchange'
                innerRadius={58}
                outerRadius={78}
                paddingAngle={4}
                cornerRadius={6}
                stroke='transparent'
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className='absolute flex flex-col items-center justify-center pointer-events-none'>
            <span className='text-[10px] font-bold tracking-wider text-muted-foreground uppercase'>
              {t('total')}
            </span>
            <span className='text-xl font-black font-mono tracking-tight text-foreground'>
              ${(totalVolume / 1000000).toFixed(1)}M
            </span>
          </div>
        </div>

        {/* Legend / Metrics List */}
        <div className='grid grid-cols-2 gap-2 mt-6 pt-4 border-t border-border/40 w-full'>
          {stats.map((item, idx) => (
            <div
              key={idx}
              className='flex items-center justify-between p-2 rounded-xl bg-background/40 border border-border/30 hover:border-border/60 transition-all duration-150'
            >
              <div className='flex items-center gap-2'>
                <div
                  className='h-2.5 w-2.5 rounded-full shrink-0 shadow-sm'
                  style={{ backgroundColor: item.color }}
                />
                <span className='text-xs font-bold text-muted-foreground'>{item.name}</span>
              </div>
              <div className='flex items-baseline gap-1.5'>
                <span className='text-xs font-black font-mono text-foreground'>{item.pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
