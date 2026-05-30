'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { cn } from '@/lib/utils';

interface LeftMetricsProps {
  tier: 'F0' | 'F1' | 'F2';
  selectedNodeId?: string;
  selectedNodeLabel?: string;
  selectedExchangeId: string;
}

// Mock Transaction Data
const mockTransactions = [
  {
    id: 'TX-101',
    user: 'Trader F2-A',
    volume: '$120,000',
    rebate: '$1,200',
    time: '2026-05-30',
    quarter: 'Q2',
    month: 'May',
    year: '2026'
  },
  {
    id: 'TX-102',
    user: 'Trader F2-B',
    volume: '$85,000',
    rebate: '$850',
    time: '2026-05-29',
    quarter: 'Q2',
    month: 'May',
    year: '2026'
  },
  {
    id: 'TX-103',
    user: 'Trader F2-C',
    volume: '$240,000',
    rebate: '$2,400',
    time: '2026-05-28',
    quarter: 'Q2',
    month: 'May',
    year: '2026'
  },
  {
    id: 'TX-104',
    user: 'Đại lý F1-X',
    volume: '$500,000',
    rebate: '$5,000',
    time: '2026-05-27',
    quarter: 'Q2',
    month: 'May',
    year: '2026'
  },
  {
    id: 'TX-105',
    user: 'Trader F2-A',
    volume: '$45,000',
    rebate: '$450',
    time: '2026-05-26',
    quarter: 'Q2',
    month: 'May',
    year: '2026'
  },
  {
    id: 'TX-106',
    user: 'Trader F2-D',
    volume: '$310,000',
    rebate: '$3,100',
    time: '2026-04-15',
    quarter: 'Q2',
    month: 'Apr',
    year: '2026'
  },
  {
    id: 'TX-107',
    user: 'Trader F2-B',
    volume: '$150,000',
    rebate: '$1,500',
    time: '2026-03-10',
    quarter: 'Q1',
    month: 'Mar',
    year: '2026'
  }
];

// Mock Chart Data
const chartData = [
  { name: 'Mon', volume: 14000, profit: 140 },
  { name: 'Tue', volume: 22000, profit: 220 },
  { name: 'Wed', volume: 18000, profit: 180 },
  { name: 'Thu', volume: 26000, profit: 260 },
  { name: 'Fri', volume: 32000, profit: 320 },
  { name: 'Sat', volume: 19000, profit: 190 },
  { name: 'Sun', volume: 29000, profit: 290 }
];

export function LeftMetrics({
  tier,
  selectedNodeId,
  selectedNodeLabel,
  selectedExchangeId
}: LeftMetricsProps) {
  const [filterPeriod, setFilterPeriod] = useState<'day' | 'month' | 'quarter' | 'year'>('day');

  // Filter transactions based on date type and selected nodes
  const filteredTx = useMemo(() => {
    let baseTx = [...mockTransactions];

    // Scoping check
    if (tier === 'F2') {
      baseTx = baseTx.filter((t) => t.user.includes('Trader F2-A')); // only show self
    } else if (selectedNodeId) {
      baseTx = baseTx.filter((t) => t.user === selectedNodeLabel || t.id.includes(selectedNodeId));
    }

    // Date range check
    const todayStr = '2026-05-30';
    if (filterPeriod === 'day') {
      return baseTx.filter((t) => t.time === todayStr);
    } else if (filterPeriod === 'month') {
      return baseTx.filter((t) => t.month === 'May');
    } else if (filterPeriod === 'quarter') {
      return baseTx.filter((t) => t.quarter === 'Q2');
    }
    return baseTx; // Year is all 2026 anyway in mock data
  }, [tier, selectedNodeId, selectedNodeLabel, filterPeriod]);

  // Determine rendering header titles
  const statsLabel = selectedNodeLabel
    ? `Báo cáo: ${selectedNodeLabel}`
    : tier === 'F0'
      ? 'Tổng Đại Lý F0'
      : tier === 'F1'
        ? 'Đại Lý F1'
        : 'Cá nhân F2';

  return (
    <div className='space-y-6 w-full'>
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
          <div className='p-4 rounded-xl bg-muted/20 border border-border/50 space-y-1.5'>
            <span className='text-[10px] text-muted-foreground uppercase font-bold tracking-wider'>
              Volume tích lũy
            </span>
            <h3 className='text-2xl font-black font-mono text-foreground'>
              {selectedNodeLabel
                ? '$340,000'
                : tier === 'F0'
                  ? '$1,245,600'
                  : tier === 'F1'
                    ? '$500,000'
                    : '$165,000'}
            </h3>
          </div>
          <div className='p-4 rounded-xl bg-muted/20 border border-border/50 space-y-1.5'>
            <span className='text-[10px] text-muted-foreground uppercase font-bold tracking-wider'>
              {tier === 'F2' ? 'Rebate nhận được' : 'Lợi nhuận ròng'}
            </span>
            <h3 className='text-2xl font-black font-mono text-primary'>
              {selectedNodeLabel
                ? '$3,400'
                : tier === 'F0'
                  ? '$24,500'
                  : tier === 'F1'
                    ? '$7,500'
                    : '$1,650'}
            </h3>
          </div>
        </CardContent>
      </Card>

      {/* Recharts Analytics chart */}
      <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl'>
        <CardHeader className='pb-3'>
          <CardTitle className='text-sm font-bold text-foreground flex items-center gap-2'>
            <Icons.trendingUp className='size-4 text-primary' />
            Biến động Volume & Lợi nhuận
          </CardTitle>
        </CardHeader>
        <CardContent className='h-[200px] w-full pt-1'>
          <ResponsiveContainer width='100%' height='100%'>
            <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id='colorVolume' x1='0' y1='0' x2='0' y2='1'>
                  <stop offset='5%' stopColor='var(--color-primary, #10b981)' stopOpacity={0.2} />
                  <stop offset='95%' stopColor='var(--color-primary, #10b981)' stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray='3 3'
                stroke='rgba(255,255,255,0.05)'
                vertical={false}
              />
              <XAxis
                dataKey='name'
                stroke='#888888'
                fontSize={10}
                tickLine={false}
                axisLine={false}
              />
              <YAxis stroke='#888888' fontSize={10} tickLine={false} axisLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(9, 9, 11, 0.95)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '12px'
                }}
                labelStyle={{ fontSize: '10px', color: '#888888', fontWeight: 'bold' }}
                itemStyle={{ fontSize: '11px', color: '#ffffff', fontWeight: 'bold' }}
              />
              <Area
                type='monotone'
                dataKey='volume'
                stroke='var(--color-primary, #10b981)'
                strokeWidth={2}
                fillOpacity={1}
                fill='url(#colorVolume)'
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Transaction table & Time filtering */}
      <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl'>
        <CardHeader className='pb-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4'>
          <div className='space-y-1'>
            <CardTitle className='text-sm font-bold text-foreground flex items-center gap-2'>
              <Icons.history className='size-4 text-primary' />
              Chi tiết giao dịch
            </CardTitle>
          </div>

          {/* Period Tabs Selector */}
          <Tabs
            value={filterPeriod}
            onValueChange={(val: any) => setFilterPeriod(val)}
            className='w-auto'
          >
            <TabsList className='bg-muted/30 border border-border/50 p-0.5 rounded-lg text-[10px] h-8 font-bold'>
              <TabsTrigger value='day' className='px-2.5 py-1 text-[10px] rounded-md'>
                Ngày
              </TabsTrigger>
              <TabsTrigger value='month' className='px-2.5 py-1 text-[10px] rounded-md'>
                Tháng
              </TabsTrigger>
              <TabsTrigger value='quarter' className='px-2.5 py-1 text-[10px] rounded-md'>
                Quý
              </TabsTrigger>
              <TabsTrigger value='year' className='px-2.5 py-1 text-[10px] rounded-md'>
                Năm
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className='p-0 overflow-x-auto'>
          {filteredTx.length > 0 ? (
            <table className='w-full text-left border-collapse text-xs select-none'>
              <thead>
                <tr className='border-b border-border/40 text-muted-foreground/60 uppercase font-black tracking-widest text-[9px] bg-muted/10'>
                  <th className='p-4'>Mã GD</th>
                  <th className='p-4'>Người giao dịch</th>
                  <th className='p-4 text-right'>Volume</th>
                  <th className='p-4 text-right'>Hoa hồng</th>
                  <th className='p-4 text-right'>Thời gian</th>
                </tr>
              </thead>
              <tbody className='divide-y divide-border/20 font-medium'>
                {filteredTx.map((tx) => (
                  <tr key={tx.id} className='hover:bg-muted/10 transition-colors'>
                    <td className='p-4 font-mono font-bold text-foreground/80'>{tx.id}</td>
                    <td className='p-4 font-bold text-foreground'>{tx.user}</td>
                    <td className='p-4 text-right font-mono font-bold text-foreground/90'>
                      {tx.volume}
                    </td>
                    <td className='p-4 text-right font-mono font-black text-primary'>
                      {tx.rebate}
                    </td>
                    <td className='p-4 text-right text-muted-foreground font-mono'>{tx.time}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className='flex flex-col items-center justify-center py-12 px-6 text-center space-y-4 min-h-[180px]'>
              <div className='size-12 rounded-xl bg-muted/40 flex items-center justify-center text-muted-foreground/60'>
                <Icons.circleX className='size-6' />
              </div>
              <div className='space-y-1.5'>
                <h4 className='text-sm font-bold text-foreground'>Không tìm thấy dữ liệu</h4>
                <p className='text-muted-foreground text-[10px] leading-relaxed max-w-xs'>
                  Không có bản ghi giao dịch nào cho lựa chọn lọc thời gian này.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
