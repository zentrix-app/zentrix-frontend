'use client';

import { Pie, PieChart, Cell } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';

const chartData = [
  { exchange: 'binance', volume: 1254300, fill: '#F3BA2F' },
  { exchange: 'bybit', volume: 845200, fill: '#FF9900' },
  { exchange: 'okx', volume: 620400, fill: '#3E4149' },
  { exchange: 'bingx', volume: 310500, fill: '#6366F1' }
];

const chartConfig = {
  volume: {
    label: 'Volume'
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
} satisfies ChartConfig;

export function PieGraph() {
  return (
    <Card className='flex h-full flex-col bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none'>
      <CardHeader className='pb-0 pt-1 px-1 flex flex-col items-start gap-1'>
        <CardTitle className='text-lg font-extrabold tracking-tight text-foreground'>
          Phân Phối Volume Giao Dịch
        </CardTitle>
        <CardDescription className='text-xs font-semibold text-muted-foreground'>
          Tỷ lệ đóng góp của từng sàn liên kết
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
                innerRadius='72%'
                outerRadius='90%'
                strokeWidth={0}
                paddingAngle={4}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>
          <div className='absolute flex flex-col items-center justify-center text-center select-none pointer-events-none'>
            <span className='text-[10px] font-extrabold text-muted-foreground uppercase tracking-widest'>
              BINGX
            </span>
            <span className='text-xl font-extrabold text-foreground font-mono mt-1'>$310,500</span>
            <span className='text-[11px] text-muted-foreground font-bold mt-0.5'>10.2%</span>
          </div>
        </div>

        {/* Legends / List items */}
        <div className='mt-6 space-y-2 w-full'>
          {/* Binance */}
          <div className='flex items-center justify-between text-xs py-1 px-1.5'>
            <div className='flex items-center gap-2'>
              <span className='h-2.5 w-2.5 rounded-full bg-[#F3BA2F]' />
              <span className='font-bold text-muted-foreground'>Binance</span>
            </div>
            <div className='flex items-center gap-1.5 font-mono'>
              <span className='font-black text-foreground'>$1,254,300</span>
              <span className='text-muted-foreground font-semibold text-[10px]'>(41.4%)</span>
            </div>
          </div>

          {/* Bybit */}
          <div className='flex items-center justify-between text-xs py-1 px-1.5'>
            <div className='flex items-center gap-2'>
              <span className='h-2.5 w-2.5 rounded-full bg-[#FF9900]' />
              <span className='font-bold text-muted-foreground'>Bybit</span>
            </div>
            <div className='flex items-center gap-1.5 font-mono'>
              <span className='font-black text-foreground'>$845,200</span>
              <span className='text-muted-foreground font-semibold text-[10px]'>(27.9%)</span>
            </div>
          </div>

          {/* OKX */}
          <div className='flex items-center justify-between text-xs py-1 px-1.5'>
            <div className='flex items-center gap-2'>
              <span className='h-2.5 w-2.5 rounded-full bg-[#3E4149]' />
              <span className='font-bold text-muted-foreground'>OKX</span>
            </div>
            <div className='flex items-center gap-1.5 font-mono'>
              <span className='font-black text-foreground'>$620,400</span>
              <span className='text-muted-foreground font-semibold text-[10px]'>(20.5%)</span>
            </div>
          </div>

          {/* BingX (Highlighted) */}
          <div className='flex items-center justify-between text-xs py-2 px-3 bg-indigo-500/5 border border-indigo-500/10 rounded-xl'>
            <div className='flex items-center gap-2'>
              <span className='h-2.5 w-2.5 rounded-full bg-[#6366F1]' />
              <span className='font-black text-foreground'>BingX</span>
            </div>
            <div className='flex items-center gap-1.5 font-mono'>
              <span className='font-black text-foreground'>$310,500</span>
              <span className='text-indigo-400 font-bold text-[10px]'>(10.2%)</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
