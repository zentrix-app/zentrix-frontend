'use client';

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { useTransactions } from '../hooks/use-exchange-manager';
import type { Period } from '@/constants/exchange-manager';

interface TransactionTableProps {
  selectedExchangeId: string;
  selectedNodeId?: string;
  selectedNodeLabel?: string;
  onBack?: () => void;
}

export function TransactionTable({
  selectedExchangeId,
  selectedNodeId,
  selectedNodeLabel,
  onBack
}: TransactionTableProps) {
  const [period, setPeriod] = useState<Period>('day');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');

  const { data, isLoading } = useTransactions(selectedExchangeId, selectedNodeId, period);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(val);
  };

  const periodOptions: { value: Period; label: string }[] = [
    { value: 'day', label: 'Hôm nay' },
    { value: 'month', label: 'Tháng này' },
    { value: 'quarter', label: 'Quý này' },
    { value: 'year', label: 'Năm nay' }
  ];

  const filteredTransactions = useMemo(() => {
    if (!data?.transactions) return [];

    return data.transactions.filter((tx) => {
      // 1. Search Query filter (matches ID or userLabel)
      const matchesSearch =
        tx.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tx.userLabel.toLowerCase().includes(searchQuery.toLowerCase());

      // 2. Category Filter (high: > 150K, low: <= 150K)
      let matchesCategory = true;
      if (categoryFilter === 'high') {
        matchesCategory = tx.volume > 150000;
      } else if (categoryFilter === 'low') {
        matchesCategory = tx.volume <= 150000;
      }

      // 3. Date Filter (YYYY-MM-DD match)
      let matchesDate = true;
      if (dateFilter) {
        matchesDate = tx.createdAt === dateFilter;
      }

      return matchesSearch && matchesCategory && matchesDate;
    });
  }, [data, searchQuery, categoryFilter, dateFilter]);

  return (
    <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden w-full animate-in fade-in zoom-in-95 duration-300'>
      <CardHeader className='pb-4 border-b border-border/40'>
        <div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
          <div className='flex items-center gap-3'>
            {onBack && (
              <Button
                variant='outline'
                size='icon'
                onClick={onBack}
                className='size-9 rounded-xl bg-background/50 border-border/60 hover:bg-background/80 hover:border-primary/40 hover:text-primary transition-all duration-200 group'
              >
                <Icons.chevronLeft className='size-5 group-hover:-translate-x-0.5 transition-transform' />
              </Button>
            )}
            <div>
              <CardTitle className='text-lg font-black text-foreground flex items-center gap-2'>
                <Icons.history className='size-5 text-primary shrink-0' />
                Lịch sử giao dịch
              </CardTitle>
              <CardDescription className='text-xs text-muted-foreground mt-0.5'>
                {selectedNodeLabel
                  ? `Đang xem các giao dịch của: ${selectedNodeLabel}`
                  : 'Danh sách các giao dịch phát sinh từ hệ thống.'}
              </CardDescription>
            </div>
          </div>

          {/* Period Selectors */}
          <div className='flex items-center gap-1.5 bg-muted/35 p-1 rounded-xl border border-border/40 w-fit shrink-0'>
            {periodOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ${
                  period === opt.value
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      {/* Search & Filter Controls Bar */}
      <div className='p-4 border-b border-border/30 bg-muted/5 flex flex-col sm:flex-row items-center gap-3.5 relative z-10'>
        {/* Search Input */}
        <div className='relative flex-1 w-full'>
          <Icons.search className='absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/45' />
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder='Tìm kiếm Mã lệnh (TX-...) hoặc Người thực hiện...'
            className='w-full bg-muted/20 border border-border/50 rounded-xl pl-9 pr-4 py-2 text-xs font-bold text-foreground placeholder:text-muted-foreground/35 focus:outline-none focus:ring-1 focus:ring-primary/45 focus:border-primary/45 transition-all'
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className='absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground text-[10px] font-bold'
            >
              Xóa
            </button>
          )}
        </div>

        <div className='flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto shrink-0'>
          {/* Category Filter */}
          <div className='relative w-full sm:w-44'>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className='w-full bg-muted/25 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary/45 focus:border-primary/45 cursor-pointer appearance-none bg-none'
            >
              <option value='all'>Phân loại: Tất cả</option>
              <option value='high'>Volume lớn (&gt; $150K)</option>
              <option value='low'>Volume nhỏ (&le; $150K)</option>
            </select>
            <div className='absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[9px] text-muted-foreground/60'>
              ▼
            </div>
          </div>

          {/* Date Picker Filter */}
          <div className='relative w-full sm:w-44'>
            <input
              type='date'
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className='w-full bg-muted/25 border border-border/50 rounded-xl px-3 py-2 text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-primary/45 focus:border-primary/45 cursor-pointer text-center'
            />
            {dateFilter && (
              <button
                type='button'
                onClick={() => setDateFilter('')}
                className='absolute right-8 top-1/2 -translate-y-1/2 text-muted-foreground/60 hover:text-foreground text-[10px] font-bold'
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      <CardContent className='p-0'>
        <div className='overflow-x-auto w-full'>
          <table className='w-full text-left border-collapse'>
            <thead>
              <tr className='border-b border-border/40 bg-muted/10 text-[10px] font-bold text-muted-foreground uppercase tracking-wider'>
                <th className='py-3.5 px-6'>Mã Giao Dịch</th>
                <th className='py-3.5 px-6'>Người Thực Hiện</th>
                <th className='py-3.5 px-6 text-right'>Volume</th>
                <th className='py-3.5 px-6 text-right'>Rebate</th>
                <th className='py-3.5 px-6 text-center'>Thời Gian</th>
              </tr>
            </thead>
            <tbody className='divide-y divide-border/20 text-xs font-semibold text-foreground'>
              {isLoading ? (
                // Skeleton loading rows
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className='animate-pulse'>
                    <td className='py-4 px-6'>
                      <div className='h-4 bg-muted/30 rounded w-16' />
                    </td>
                    <td className='py-4 px-6'>
                      <div className='h-4 bg-muted/30 rounded w-24' />
                    </td>
                    <td className='py-4 px-6 text-right'>
                      <div className='h-4 bg-muted/30 rounded w-20 ml-auto' />
                    </td>
                    <td className='py-4 px-6 text-right'>
                      <div className='h-4 bg-muted/30 rounded w-16 ml-auto' />
                    </td>
                    <td className='py-4 px-6 text-center'>
                      <div className='h-4 bg-muted/30 rounded w-24 mx-auto' />
                    </td>
                  </tr>
                ))
              ) : !filteredTransactions || filteredTransactions.length === 0 ? (
                // Empty state
                <tr>
                  <td colSpan={5} className='py-12 text-center text-muted-foreground'>
                    <div className='flex flex-col items-center justify-center space-y-3'>
                      <div className='size-12 rounded-full bg-muted/30 flex items-center justify-center border border-border/50 text-muted-foreground/60'>
                        <Icons.info className='size-6' />
                      </div>
                      <span className='font-bold text-xs'>Không tìm thấy giao dịch nào</span>
                      <p className='text-[10px] max-w-xs text-center leading-normal'>
                        Không có giao dịch nào khớp với bộ lọc tìm kiếm được cấu hình.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredTransactions.map((tx) => (
                  <tr
                    key={tx.id}
                    className='hover:bg-muted/10 transition-colors duration-150 group'
                  >
                    <td className='py-3.5 px-6 font-mono font-bold text-muted-foreground group-hover:text-foreground transition-colors'>
                      {tx.id}
                    </td>
                    <td className='py-3.5 px-6 font-bold text-foreground'>{tx.userLabel}</td>
                    <td className='py-3.5 px-6 text-right font-mono font-bold text-foreground'>
                      {formatCurrency(tx.volume)}
                    </td>
                    <td className='py-3.5 px-6 text-right font-mono font-black text-primary'>
                      {formatCurrency(tx.rebate)}
                    </td>
                    <td className='py-3.5 px-6 text-center font-mono font-bold text-muted-foreground'>
                      {tx.createdAt}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
