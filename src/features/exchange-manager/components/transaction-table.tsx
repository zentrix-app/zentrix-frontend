'use client';

import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { brokerService } from '../broker.service';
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
  const brokerSlug = selectedExchangeId || null;
  const { data, isLoading } = useQuery({
    queryKey: ['brokers', 'transactions', brokerSlug, selectedNodeId, period],
    queryFn: () => brokerService.getTransactions(brokerSlug, selectedNodeId, period),
    enabled: !!brokerSlug
  });

  const filteredTransactions = useMemo(() => {
    if (!data?.transactions) return [];

    const query = searchQuery.trim().toLowerCase();
    if (!query) return data.transactions;

    return data.transactions.filter(
      (tx) => tx.id.toLowerCase().includes(query) || tx.userLabel.toLowerCase().includes(query)
    );
  }, [data?.transactions, searchQuery]);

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

          {/* Right Side: Search and Period Controls */}
          <div className='flex flex-col sm:flex-row items-center gap-3 shrink-0 w-full md:w-auto'>
            {/* Search Input Field */}
            <div className='relative flex items-center w-full sm:w-60 md:w-64'>
              <Icons.search className='absolute left-3 size-4 text-muted-foreground/60' />
              <input
                type='text'
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder='Tìm mã GD, người thực hiện...'
                className='w-full bg-muted/20 border border-border/50 pl-9 pr-8 py-1.5 text-xs font-bold rounded-xl focus:outline-none focus:ring-1 focus:ring-primary/45 focus:border-primary/45 transition-all leading-none placeholder:text-muted-foreground/40 text-foreground'
              />
              {searchQuery && (
                <button
                  type='button'
                  onClick={() => setSearchQuery('')}
                  className='absolute right-2.5 p-0.5 text-muted-foreground/60 hover:text-foreground rounded transition-colors'
                >
                  <Icons.close className='size-3.5' />
                </button>
              )}
            </div>

            {/* Period Selectors */}
            <div className='flex items-center gap-1.5 bg-muted/35 p-1 rounded-xl border border-border/40 w-fit shrink-0 w-full sm:w-auto justify-center'>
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
        </div>
      </CardHeader>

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
              ) : filteredTransactions.length === 0 ? (
                // Empty state
                <tr>
                  <td colSpan={5} className='py-12 text-center text-muted-foreground'>
                    <div className='flex flex-col items-center justify-center space-y-3'>
                      <div className='size-12 rounded-full bg-muted/30 flex items-center justify-center border border-border/50 text-muted-foreground/60'>
                        <Icons.info className='size-6' />
                      </div>
                      <span className='font-bold text-xs'>
                        {searchQuery
                          ? 'Không tìm thấy kết quả tìm kiếm'
                          : 'Không tìm thấy giao dịch nào'}
                      </span>
                      <p className='text-[10px] max-w-xs text-center leading-normal'>
                        {searchQuery
                          ? `Không có giao dịch nào khớp với từ khóa tìm kiếm: "${searchQuery}"`
                          : 'Không phát sinh lệnh giao dịch hoặc phí rebate nào trong khoảng thời gian được chọn.'}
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
