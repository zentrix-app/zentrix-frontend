'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Pie, PieChart, Cell, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { EXCHANGE_SHARE_DATA, type ExchangeSharePoint } from '../constants/overview-data';
import { useTranslations } from 'next-intl';

export function PieGraph() {
  const t = useTranslations('overview.donutChart');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const totalVolume = EXCHANGE_SHARE_DATA.reduce((acc, curr) => acc + curr.volume, 0);

  const activeItem: ExchangeSharePoint | null =
    activeIndex !== null ? EXCHANGE_SHARE_DATA[activeIndex] : null;

  return (
    <Card className='flex h-full flex-col bg-card/40 border border-border/50 p-5 rounded-2xl shadow-xl backdrop-blur-md hover:border-border/80 transition-all duration-200 select-none'>
      {/* Header */}
      <CardHeader className='pb-2 pt-1 px-1 flex flex-col items-start gap-1 border-b border-border/20'>
        <div className='flex items-center gap-2'>
          <div className='p-1.5 rounded-lg bg-primary/10 text-primary border border-primary/20'>
            <Icons.pieGraph className='size-4' />
          </div>
          <CardTitle className='text-base font-black tracking-tight text-foreground'>
            {t('title')}
          </CardTitle>
        </div>
        <CardDescription className='text-xs font-semibold text-muted-foreground'>
          {t('subtitle')}
        </CardDescription>
      </CardHeader>

      <CardContent className='flex flex-col flex-1 pb-2 pt-5 px-1 justify-between'>
        {/* Donut Chart with Center Data */}
        <div className='relative mx-auto aspect-square w-full max-h-[190px] flex items-center justify-center'>
          <ResponsiveContainer width='100%' height='100%'>
            <PieChart>
              <Pie
                data={EXCHANGE_SHARE_DATA}
                dataKey='volume'
                nameKey='name'
                innerRadius='70%'
                outerRadius='92%'
                strokeWidth={0}
                paddingAngle={3}
                onMouseEnter={(_, index) => setActiveIndex(index)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                {EXCHANGE_SHARE_DATA.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.fill}
                    className='transition-all duration-200 cursor-pointer outline-none'
                    opacity={activeIndex === null || activeIndex === index ? 1 : 0.45}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>

          {/* Dynamic Center Label */}
          <div className='absolute flex flex-col items-center justify-center text-center select-none pointer-events-none'>
            <span className='text-[10px] font-black text-muted-foreground uppercase tracking-widest'>
              {activeItem ? activeItem.name : t('centerTotal')}
            </span>
            <span className='text-lg font-black text-foreground font-mono mt-0.5 tracking-tight'>
              {activeItem
                ? `$${(activeItem.volume / 1000).toFixed(1)}k`
                : `$${(totalVolume / 1_000_000).toFixed(2)}M`}
            </span>
            <span className='text-[10px] text-emerald-400 font-extrabold mt-0.5'>
              {activeItem ? t('marketShare', { share: activeItem.share }) : t('connectedBrokers')}
            </span>
          </div>
        </div>

        {/* Exchange Market Share List with 1-click Navigation */}
        <div className='mt-5 space-y-1.5 w-full'>
          {EXCHANGE_SHARE_DATA.map((item, idx) => {
            const isHovered = activeIndex === idx;
            return (
              <Link
                key={item.exchange}
                href={`/dashboard/exchange-manager?exchange=${item.exchange}`}
                onMouseEnter={() => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
                className={`flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl border transition-all cursor-pointer group ${
                  isHovered
                    ? 'bg-muted/60 border-border/80 shadow-sm scale-[1.02]'
                    : 'bg-muted/20 border-transparent hover:bg-muted/40'
                }`}
              >
                <div className='flex items-center gap-2'>
                  <span
                    className='h-2.5 w-2.5 rounded-full shrink-0 shadow-sm'
                    style={{ backgroundColor: item.fill }}
                  />
                  <span className='font-bold text-foreground group-hover:text-primary transition-colors'>
                    {item.name}
                  </span>
                </div>
                <div className='flex items-center gap-2 font-mono'>
                  <span className='font-black text-foreground'>
                    ${item.volume.toLocaleString()}
                  </span>
                  <span className='text-muted-foreground font-bold text-[10px] bg-muted/60 px-1.5 py-0.5 rounded'>
                    {item.share}%
                  </span>
                  <Icons.chevronRight className='size-3 text-muted-foreground/50 group-hover:text-primary group-hover:translate-x-0.5 transition-all' />
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
