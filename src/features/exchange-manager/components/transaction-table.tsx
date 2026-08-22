'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import { brokerService, type Transaction } from '@/lib/services';
import type { Period } from '../constants';
import { useExchangeParams } from '../hooks/use-exchange-params';
import { useExchangeRealtimeStore } from '../store/use-exchange-realtime-store';
import { toast } from 'sonner';
import { useTranslations } from 'next-intl';

interface TransactionTableProps {
  selectedExchangeId: string;
  selectedNodeId?: string;
}

function formatCurrency(val: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(val);
}

const TRADING_PAIRS = ['BTC/USDT', 'ETH/USDT', 'SOL/USDT', 'XAU/USD', 'BNB/USDT', 'EUR/USD'];

export function TransactionTable({ selectedExchangeId, selectedNodeId }: TransactionTableProps) {
  const t = useTranslations('exchange.table');
  const tPeriods = useTranslations('overview.periods');
  const [params, setParams] = useExchangeParams();
  const period = (params.period as Period) || 'day';
  const searchQuery = params.search || '';

  // Zustand Realtime Store subscription
  const realtimeTransactions = useExchangeRealtimeStore((state) => state.realtimeTransactions);
  const addTransaction = useExchangeRealtimeStore((state) => state.addTransaction);

  // Real-time Trade Simulation Switch State
  const [isSimulating, setIsSimulating] = useState(false);

  const brokerSlug = selectedExchangeId || null;
  const { data, isLoading } = useQuery({
    queryKey: ['brokers', 'transactions', brokerSlug, selectedNodeId, period, searchQuery],
    queryFn: () => brokerService.getTransactions(brokerSlug, selectedNodeId, period, searchQuery),
    enabled: !!brokerSlug
  });

  // Simulated WebSocket feed generator for testing real-time stream performance
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      const randomVol = Math.floor(Math.random() * 50000) + 1000;
      const randomRebate = Math.floor(randomVol * 0.01);
      const mockUsers = ['Trader F2-A', 'Trader F2-B', 'Trader F2-C', 'Trader F2-D', 'Trader F2-E'];
      const mockUser = mockUsers[Math.floor(Math.random() * mockUsers.length)];

      const newTx: Transaction = {
        id: `TX-LIVE-${Math.floor(Math.random() * 9000) + 1000}`,
        userId: selectedNodeId || 'F2-LIVE',
        userLabel: mockUser,
        volume: randomVol,
        rebate: randomRebate,
        createdAt: new Date().toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        }),
        quarter: 'Q2',
        month: 'May',
        year: 2026
      };

      addTransaction(newTx);
    }, 2000);

    return () => clearInterval(interval);
  }, [isSimulating, selectedNodeId, addTransaction]);

  // Combine real-time incoming transactions with server historical transactions
  const combinedTransactions = useMemo(() => {
    const historical = data?.transactions || [];
    if (!realtimeTransactions.length) return historical;

    let filteredRealtime = realtimeTransactions;
    if (selectedNodeId) {
      filteredRealtime = filteredRealtime.filter((tx) => tx.userId === selectedNodeId);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      filteredRealtime = filteredRealtime.filter(
        (tx) => tx.id.toLowerCase().includes(q) || tx.userLabel.toLowerCase().includes(q)
      );
    }

    return [...filteredRealtime, ...historical];
  }, [data?.transactions, realtimeTransactions, selectedNodeId, searchQuery]);

  const totalVol = useMemo(() => {
    return combinedTransactions.reduce((acc, curr) => acc + curr.volume, 0);
  }, [combinedTransactions]);

  const totalRebate = useMemo(() => {
    return combinedTransactions.reduce((acc, curr) => acc + curr.rebate, 0);
  }, [combinedTransactions]);

  const periodOptions: { value: Period; label: string }[] = [
    { value: 'day', label: tPeriods('day') },
    { value: 'month', label: tPeriods('month') },
    { value: 'quarter', label: tPeriods('quarter') },
    { value: 'year', label: tPeriods('year') }
  ];

  const handleExportCSV = () => {
    if (!combinedTransactions.length) {
      toast.error('Không có dữ liệu giao dịch để xuất file!');
      return;
    }

    const headers = 'TxID,Trader,Pair,Volume ($),Rebate ($),Time\n';
    const rows = combinedTransactions
      .map(
        (t, idx) =>
          `"${t.id}","${t.userLabel}","${TRADING_PAIRS[idx % TRADING_PAIRS.length]}",${t.volume},${t.rebate},"${t.createdAt}"`
      )
      .join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `rebates-${selectedExchangeId}-${period}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Đã xuất báo cáo ${combinedTransactions.length} giao dịch!`);
  };

  return (
    <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden w-full h-full flex flex-col animate-in fade-in zoom-in-95 duration-300'>
      {/* Header Controls Container */}
      <CardHeader className='p-3.5 sm:p-4 pb-3 border-b border-border/40 shrink-0 space-y-3'>
        {/* Row 1: Title, Live Switch Badge & Period Buttons */}
        <div className='flex flex-wrap items-center justify-between gap-2.5'>
          <div className='flex items-center gap-2 min-w-0'>
            <CardTitle className='text-sm sm:text-base font-black text-foreground flex items-center gap-2 flex-wrap'>
              <span className='flex items-center gap-1.5 shrink-0'>
                <Icons.history className='size-4 text-primary shrink-0' />
                {t('title')}
              </span>

              {/* Live Feed Status Switch Badge */}
              <button
                type='button'
                onClick={() => setIsSimulating(!isSimulating)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                  isSimulating
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm shadow-emerald-500/20 animate-pulse'
                    : 'bg-muted/40 text-muted-foreground border border-border/50 hover:border-primary/40 hover:text-foreground'
                }`}
                title='Bấm để bật/tắt luồng giao dịch realtime giả lập'
              >
                <span
                  className={`size-1.5 rounded-full ${
                    isSimulating ? 'bg-emerald-400 animate-ping' : 'bg-muted-foreground/60'
                  }`}
                />
                {isSimulating ? t('liveFeedOn') : t('simulatorOff')}
              </button>
            </CardTitle>
          </div>

          {/* Controls: Period Buttons & Export */}
          <div className='flex items-center gap-2 ml-auto'>
            <div className='flex items-center gap-1 bg-muted/30 p-1 rounded-xl border border-border/40 shrink-0'>
              {periodOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setParams({ period: opt.value })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all duration-200 ${
                    period === opt.value
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Button
              variant='outline'
              size='sm'
              onClick={handleExportCSV}
              className='h-8 px-2.5 rounded-xl border-border/50 text-[11px] font-bold gap-1 hover:bg-muted/50 text-foreground'
              title='Export CSV'
            >
              <Icons.download className='size-3.5 text-primary' />
              <span className='hidden sm:inline'>{t('exportCsv')}</span>
            </Button>
          </div>
        </div>

        {/* Row 2: Search Bar */}
        <div className='flex items-center gap-2 w-full'>
          <div className='relative flex items-center w-full'>
            <Icons.search className='absolute left-3.5 size-4 text-muted-foreground/60' />
            <input
              type='text'
              value={searchQuery}
              onChange={(e) => setParams({ search: e.target.value || null })}
              placeholder={t('searchPlaceholder')}
              className='w-full h-9 bg-muted/30 hover:bg-muted/40 border border-border/60 pl-9 pr-9 text-xs font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/60 transition-all placeholder:text-muted-foreground/50 text-foreground shadow-xs'
            />
            {searchQuery && (
              <button
                type='button'
                onClick={() => setParams({ search: null })}
                className='absolute right-3 p-1 text-muted-foreground/60 hover:text-foreground rounded-lg transition-colors'
              >
                <Icons.close className='size-3.5' />
              </button>
            )}
          </div>
        </div>
      </CardHeader>

      {/* Table Container with Internal Scroll */}
      <CardContent className='p-0 flex-1 min-h-0 overflow-y-auto overflow-x-auto relative flex flex-col justify-between'>
        <table className='w-full text-left border-collapse min-w-[520px]'>
          <thead className='sticky top-0 z-10 bg-card/95 backdrop-blur-md border-b border-border/40 shadow-xs'>
            <tr className='text-[10px] font-black text-muted-foreground uppercase tracking-wider'>
              <th className='py-2.5 px-3.5 w-28 whitespace-nowrap'>{t('colTxId')}</th>
              <th className='py-2.5 px-3.5 whitespace-nowrap min-w-[120px]'>{t('colTrader')}</th>
              <th className='py-2.5 px-3.5 text-right whitespace-nowrap'>{t('colVolume')}</th>
              <th className='py-2.5 px-3.5 text-right whitespace-nowrap'>{t('colRebate')}</th>
              <th className='py-2.5 px-3.5 text-center w-24 whitespace-nowrap'>{t('colTime')}</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/20 text-xs font-semibold text-foreground'>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className='animate-pulse' aria-hidden='true'>
                  <td className='py-3 px-3.5'>
                    <div className='h-3.5 bg-muted/30 rounded w-16' />
                  </td>
                  <td className='py-3 px-3.5'>
                    <div className='h-3.5 bg-muted/30 rounded w-24' />
                  </td>
                  <td className='py-3 px-3.5 text-right'>
                    <div className='h-3.5 bg-muted/30 rounded w-20 ml-auto' />
                  </td>
                  <td className='py-3 px-3.5 text-right'>
                    <div className='h-3.5 bg-muted/30 rounded w-16 ml-auto' />
                  </td>
                  <td className='py-3 px-3.5 text-center'>
                    <div className='h-3.5 bg-muted/30 rounded w-16 mx-auto' />
                  </td>
                </tr>
              ))
            ) : combinedTransactions.length === 0 ? (
              <tr>
                <td colSpan={5} className='py-12 text-center text-muted-foreground'>
                  <div className='flex flex-col items-center justify-center space-y-2.5'>
                    <div className='size-10 rounded-full bg-muted/30 flex items-center justify-center border border-border/50 text-muted-foreground/60'>
                      <Icons.info className='size-5' />
                    </div>
                    <span className='font-bold text-xs'>
                      {searchQuery ? t('noTradesFound') : t('noTradesDesc')}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              combinedTransactions.map((tx, index) => {
                const isLive = tx.id.startsWith('TX-LIVE');
                const pair = TRADING_PAIRS[index % TRADING_PAIRS.length];
                const isBuy = index % 2 === 0;

                return (
                  <tr
                    key={tx.id}
                    className={`transition-colors duration-150 group ${
                      isLive
                        ? 'bg-emerald-500/10 hover:bg-emerald-500/15 animate-in fade-in slide-in-from-top-1 duration-300'
                        : 'hover:bg-muted/20'
                    }`}
                  >
                    {/* TxID */}
                    <td className='py-2.5 px-3.5 font-mono font-bold text-muted-foreground group-hover:text-foreground transition-colors whitespace-nowrap'>
                      <div className='flex items-center gap-1.5'>
                        {isLive && (
                          <span className='px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-400 text-[8px] font-black uppercase shrink-0 animate-pulse'>
                            LIVE
                          </span>
                        )}
                        <span>{tx.id}</span>
                      </div>
                    </td>

                    {/* Trader and Ticker Pair */}
                    <td className='py-2.5 px-3.5 font-bold text-foreground whitespace-nowrap'>
                      <div className='space-y-0.5'>
                        <div className='flex items-center gap-1.5'>
                          <span className='truncate max-w-[130px]' title={tx.userLabel}>
                            {tx.userLabel}
                          </span>
                          <span
                            className={`text-[8px] font-black px-1 rounded font-mono ${
                              isBuy
                                ? 'bg-emerald-500/10 text-emerald-400'
                                : 'bg-red-500/10 text-red-400'
                            }`}
                          >
                            {isBuy ? 'BUY' : 'SELL'}
                          </span>
                        </div>
                        <p className='text-[10px] text-muted-foreground font-mono font-normal'>
                          {pair}
                        </p>
                      </div>
                    </td>

                    {/* Volume */}
                    <td className='py-2.5 px-3.5 text-right font-mono font-bold text-foreground whitespace-nowrap'>
                      {formatCurrency(tx.volume)}
                    </td>

                    {/* Rebate */}
                    <td className='py-2.5 px-3.5 text-right font-mono font-black text-emerald-400 whitespace-nowrap'>
                      +{formatCurrency(tx.rebate)}
                    </td>

                    {/* Time */}
                    <td className='py-2.5 px-3.5 text-center font-mono text-[10px] font-bold text-muted-foreground whitespace-nowrap'>
                      {tx.createdAt}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>

        {/* Footer Summary Row */}
        {combinedTransactions.length > 0 && (
          <div className='p-3 bg-muted/20 border-t border-border/30 flex items-center justify-between text-xs font-bold shrink-0 sticky bottom-0 backdrop-blur-md'>
            <div className='text-muted-foreground text-[11px]'>
              {t('totalTradesSummary', { count: combinedTransactions.length })}
            </div>
            <div className='flex items-center gap-4 font-mono text-xs'>
              <span>
                Vol: <span className='text-foreground font-black'>{formatCurrency(totalVol)}</span>
              </span>
              <span>
                Rebate:{' '}
                <span className='text-emerald-400 font-black'>+{formatCurrency(totalRebate)}</span>
              </span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
