'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { cn, formatCurrency } from '@/lib/utils';
import { formatAmount } from '@/lib/format-number';
import type { Transaction, Period } from '../types';
import { useBrokerTransactions } from '../queries';
import { useExchangeParams } from '../hooks';
import { useExchangeRealtimeStore } from '../store';

// The simulated feed fabricates trades, so it is never offered in production builds
const SIMULATOR_ENABLED = process.env.NODE_ENV !== 'production';

interface TransactionTableProps {
  selectedExchangeId: string;
  selectedNodeId?: string;
}

export function TransactionTable({ selectedExchangeId, selectedNodeId }: TransactionTableProps) {
  const t = useTranslations('exchange.transactionTable');
  const [params, setParams] = useExchangeParams();
  const period = (params.period as Period) || 'day';
  const searchQuery = params.search || '';
  const page = params.page || 1;

  // Zustand Realtime Store subscription
  const realtimeTransactions = useExchangeRealtimeStore((state) => state.realtimeTransactions);
  const addTransaction = useExchangeRealtimeStore((state) => state.addTransaction);

  // Real-time Trade Simulation Switch State
  const [isSimulating, setIsSimulating] = useState(false);

  const brokerSlug = selectedExchangeId || null;
  const { data, isLoading } = useBrokerTransactions(
    brokerSlug,
    selectedNodeId,
    period,
    searchQuery,
    page
  );

  // Simulated WebSocket feed generator for testing real-time stream performance
  useEffect(() => {
    if (!isSimulating) return;

    const interval = setInterval(() => {
      const randomVol = Math.round(Math.random() * 500) / 100 + 0.01;
      const randomRebate = Math.round(randomVol * 800) / 100;
      const traderAccounts = [
        'Trader Long (MT5-882190)',
        'Trader Duyên (MT5-991204)',
        'Trader Khoa (MT5-773412)',
        'Trader Hùng (MT5-882190)'
      ];
      const activeTrader = traderAccounts[Math.floor(Math.random() * traderAccounts.length)];

      const newTx: Transaction = {
        id: `TX-LIVE-${Math.floor(Math.random() * 9000) + 1000}`,
        userId: selectedNodeId || 'F2-LIVE',
        userLabel: activeTrader,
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
    }, 1500);

    return () => clearInterval(interval);
  }, [isSimulating, selectedNodeId, addTransaction]);

  // Combine real-time incoming transactions with server historical transactions
  const combinedTransactions = useMemo(() => {
    const historical = data?.transactions || [];
    if (!realtimeTransactions.length) return historical;

    // Filter real-time items if node selection or search is active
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

  const periodOptions: { value: Period; label: string }[] = [
    { value: 'day', label: t('filterDay') },
    { value: 'month', label: t('filterMonth') },
    { value: 'quarter', label: t('filterQuarter') },
    { value: 'year', label: t('filterYear') }
  ];

  return (
    <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden w-full h-full flex flex-col animate-in fade-in zoom-in-95 duration-300'>
      {/* Header Controls Container */}
      <CardHeader className='p-3.5 sm:p-4 pb-3 border-b border-border/40 shrink-0 space-y-3'>
        {/* Row 1: Title, Live Switch Badge & Period Buttons */}
        <div className='flex flex-wrap items-center justify-between gap-2.5'>
          <div className='flex items-center gap-2 min-w-0'>
            <div className='min-w-0'>
              <CardTitle className='text-sm sm:text-base font-black text-foreground flex items-center gap-2 flex-wrap'>
                <span className='flex items-center gap-1.5 shrink-0'>
                  <Icons.history className='size-4 text-primary shrink-0' />
                  {t('title')}
                </span>

                {/* Live Feed Status Switch Badge */}
                {SIMULATOR_ENABLED && (
                  <button
                    type='button'
                    onClick={() => setIsSimulating(!isSimulating)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer',
                      isSimulating
                        ? 'bg-primary/20 text-primary border border-primary/40 shadow-sm shadow-primary/20 animate-pulse'
                        : 'bg-muted/40 text-muted-foreground border border-border/50 hover:border-primary/40 hover:text-foreground'
                    )}
                    title={t('realtimeToggleTitle')}
                  >
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        isSimulating ? 'bg-primary animate-ping' : 'bg-muted-foreground/60'
                      )}
                    />
                    {isSimulating ? 'LIVE' : 'REALTIME'}
                  </button>
                )}
              </CardTitle>
            </div>
          </div>

          {/* Period Selection Buttons */}
          <div className='flex items-center gap-1 bg-muted/30 p-1 rounded-xl border border-border/40 shrink-0 ml-auto'>
            {periodOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setParams({ period: opt.value })}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-extrabold transition-all duration-200',
                  period === opt.value
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Row 2: Search Bar & Context Info */}
        <div className='flex items-center gap-2 w-full'>
          <div className='relative flex items-center w-full'>
            <Icons.search className='absolute left-3.5 size-4 text-muted-foreground/60' />
            <input
              type='text'
              value={searchQuery}
              onChange={(e) => setParams({ search: e.target.value || null })}
              placeholder={t('searchPlaceholder')}
              className='w-full h-10 bg-muted/30 hover:bg-muted/40 border border-border/60 pl-10 pr-10 text-xs sm:text-sm font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/60 transition-all placeholder:text-muted-foreground/50 text-foreground shadow-xs'
            />
            {searchQuery && (
              <button
                type='button'
                onClick={() => setParams({ search: null })}
                className='absolute right-3 p-1 text-muted-foreground/60 hover:text-foreground rounded-lg transition-colors'
              >
                <Icons.close className='size-4' />
              </button>
            )}
          </div>
        </div>
      </CardHeader>

      {/* Table Container with Internal Scroll */}
      <CardContent className='p-0 flex-1 min-h-0 overflow-y-auto overflow-x-auto relative'>
        <table className='w-full text-left border-collapse min-w-[500px]'>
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
              // Skeleton loading rows
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className='animate-pulse'>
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
              // Empty state
              <tr>
                <td colSpan={5} className='py-12 text-center text-muted-foreground'>
                  <div className='flex flex-col items-center justify-center space-y-2.5'>
                    <div className='size-10 rounded-full bg-muted/30 flex items-center justify-center border border-border/50 text-muted-foreground/60'>
                      <Icons.info className='size-5' />
                    </div>
                    <span className='font-bold text-xs'>
                      {searchQuery ? t('noSearchFound') : t('noTransactionsPeriod')}
                    </span>
                    <p className='text-[10px] max-w-xs text-center leading-normal text-muted-foreground/70'>
                      {searchQuery
                        ? t('noSearchFoundDesc', { query: searchQuery })
                        : t('noTransactionsPeriodDesc')}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              combinedTransactions.map((tx) => {
                const isLive = tx.id.startsWith('TX-LIVE');
                return (
                  <tr
                    key={tx.id}
                    className={cn(
                      'transition-colors duration-150 group',
                      isLive
                        ? 'bg-primary/10 hover:bg-primary/15 animate-in fade-in slide-in-from-top-1 duration-300'
                        : 'hover:bg-muted/10'
                    )}
                  >
                    <td className='py-2.5 px-3.5 font-mono font-bold text-muted-foreground group-hover:text-foreground transition-colors whitespace-nowrap'>
                      <div className='flex items-center gap-1.5'>
                        {isLive && (
                          <span className='px-1 py-0.2 rounded bg-primary/20 text-primary text-[8px] font-black uppercase shrink-0'>
                            NEW
                          </span>
                        )}
                        <span>{tx.id}</span>
                      </div>
                    </td>
                    <td
                      className='py-2.5 px-3.5 font-bold text-foreground whitespace-nowrap truncate max-w-[140px]'
                      title={tx.userLabel}
                    >
                      {tx.userLabel}
                    </td>
                    <td className='py-2.5 px-3.5 text-right font-mono font-bold text-foreground whitespace-nowrap'>
                      {formatAmount(tx.volume)}
                    </td>
                    <td className='py-2.5 px-3.5 text-right font-mono font-black text-primary whitespace-nowrap'>
                      {formatCurrency(tx.rebate)}
                    </td>
                    <td className='py-2.5 px-3.5 text-center font-mono text-[11px] font-bold text-muted-foreground whitespace-nowrap'>
                      {tx.createdAt}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
