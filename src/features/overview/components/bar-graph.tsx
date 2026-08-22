'use client';

import React from 'react';
import { Bar, BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { EXCHANGE_PROFIT_BAR_DATA } from '../constants/overview-data';
import { useTranslations } from 'next-intl';

interface BarTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: (typeof EXCHANGE_PROFIT_BAR_DATA)[number] }>;
}

function BarGraphTooltip({ active, payload }: BarTooltipProps) {
  const t = useTranslations('overview.barChart');

  if (active && payload && payload.length) {
    const d = payload[0].payload;
    return (
      <div className='rounded-xl border border-border/80 bg-background/95 p-3 shadow-2xl backdrop-blur-md text-xs space-y-1.5 min-w-[160px]'>
        <p className='font-black text-foreground border-b border-border/40 pb-1 flex items-center justify-between'>
          <span>{d.name}</span>
          <span className='size-2 rounded-full' style={{ backgroundColor: d.fill }} />
        </p>
        <div className='flex items-center justify-between text-muted-foreground'>
          <span>{t('rebateRate')}</span>
          <span className='font-black text-foreground font-mono'>{d.rebateRate}%</span>
        </div>
        <div className='flex items-center justify-between text-emerald-400 font-bold'>
          <span>{t('netProfit')}</span>
          <span className='font-black font-mono'>+${d.profitAmount.toLocaleString()}</span>
        </div>
      </div>
    );
  }
  return null;
}

export function BarGraph() {
  const t = useTranslations('overview.barChart');

  return (
    <Card className='flex flex-col bg-card/40 border border-border/50 p-5 rounded-2xl shadow-xl backdrop-blur-md hover:border-border/80 transition-all duration-200 select-none h-full'>
      <CardHeader className='pb-4 pt-1 px-1 flex flex-row items-start justify-between gap-2 border-b border-border/20'>
        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2'>
            <div className='p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'>
              <Icons.chartBar className='size-4' />
            </div>
            <CardTitle className='text-base font-black tracking-tight text-foreground'>
              {t('title')}
            </CardTitle>
          </div>
          <CardDescription className='text-xs text-muted-foreground'>
            {t('subtitle')}
          </CardDescription>
        </div>
        <div className='border border-emerald-500/25 bg-emerald-500/10 text-emerald-400 rounded-lg px-2.5 py-1 text-xs font-black font-mono select-none flex items-center gap-1 shadow-sm'>
          <Icons.check className='size-3' />
          USD
        </div>
      </CardHeader>

      <CardContent className='flex-1 pb-1 pt-6 px-1 flex flex-col justify-between'>
        <div className='w-full h-[240px] sm:h-[260px]'>
          <ResponsiveContainer width='100%' height='100%'>
            <BarChart
              data={EXCHANGE_PROFIT_BAR_DATA}
              margin={{ top: 15, right: 10, left: -15, bottom: 0 }}
              barSize={34}
            >
              <XAxis
                dataKey='name'
                tickLine={false}
                axisLine={false}
                tickMargin={10}
                className='text-xs font-black text-muted-foreground'
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(val) => `${val}%`}
                className='text-[10px] font-mono text-muted-foreground'
                domain={[0, 60]}
              />
              <Tooltip cursor={{ fill: 'rgba(255,255,255,0.03)' }} content={<BarGraphTooltip />} />
              <Bar dataKey='rebateRate' radius={[8, 8, 4, 4]}>
                {EXCHANGE_PROFIT_BAR_DATA.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Bottom indicators */}
        <div className='grid grid-cols-5 gap-2 pt-3 border-t border-border/20 text-center'>
          {EXCHANGE_PROFIT_BAR_DATA.map((item) => (
            <div key={item.slug} className='flex flex-col items-center gap-0.5'>
              <span className='text-[10px] font-extrabold text-muted-foreground uppercase'>
                {item.name}
              </span>
              <span className='text-xs font-black font-mono text-foreground'>
                {item.rebateRate}%
              </span>
              <span className='text-[10px] text-emerald-400 font-mono font-bold'>
                ${(item.profitAmount / 1000).toFixed(0)}k
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
