'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { RECENT_TRADES_ACTIVITY } from '../constants/overview-data';
import { useTranslations } from 'next-intl';

type CategoryFilter = 'all' | 'crypto' | 'forex';

export function RecentTradesFeed() {
  const t = useTranslations('overview.recentTrades');
  const [category, setCategory] = useState<CategoryFilter>('all');

  const filteredTrades = useMemo(() => {
    if (category === 'all') return RECENT_TRADES_ACTIVITY;
    if (category === 'crypto') {
      return RECENT_TRADES_ACTIVITY.filter(
        (t) =>
          t.pair.includes('BTC') ||
          t.pair.includes('ETH') ||
          t.pair.includes('SOL') ||
          t.pair.includes('BNB') ||
          t.pair.includes('DOGE')
      );
    }
    return RECENT_TRADES_ACTIVITY.filter(
      (t) => t.pair.includes('XAU') || t.pair.includes('EUR') || t.pair.includes('USD')
    );
  }, [category]);

  return (
    <Card className='bg-card/40 border border-border/50 rounded-2xl shadow-xl backdrop-blur-md hover:border-border/80 transition-all duration-200 select-none flex flex-col h-full overflow-hidden'>
      {/* Header */}
      <CardHeader className='p-5 border-b border-border/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0'>
        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2'>
            <div className='p-1.5 rounded-lg bg-blue-500/10 text-blue-400 border border-blue-500/20'>
              <Icons.history className='size-4' />
            </div>
            <CardTitle className='text-base font-black tracking-tight text-foreground'>
              {t('title')}
            </CardTitle>
          </div>
          <CardDescription className='text-xs text-muted-foreground'>
            {t('subtitle')}
          </CardDescription>
        </div>

        {/* Category Filters */}
        <div className='flex items-center gap-2'>
          <div className='flex items-center bg-muted/40 p-0.5 rounded-xl border border-border/40 text-[11px] font-bold'>
            <button
              onClick={() => setCategory('all')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                category === 'all'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('all')}
            </button>
            <button
              onClick={() => setCategory('crypto')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                category === 'crypto'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('crypto')}
            </button>
            <button
              onClick={() => setCategory('forex')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                category === 'forex'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t('forex')}
            </button>
          </div>

          <Link href='/dashboard/exchange-manager'>
            <Button
              variant='ghost'
              size='sm'
              className='h-8 px-2 rounded-lg text-xs font-bold text-muted-foreground hover:text-foreground gap-1'
            >
              <Icons.arrowRight className='size-3.5' />
            </Button>
          </Link>
        </div>
      </CardHeader>

      <CardContent className='p-3 flex-1 overflow-y-auto divide-y divide-border/20 space-y-1'>
        {filteredTrades.map((trade) => {
          const isBuy = trade.type === 'BUY';
          return (
            <div
              key={trade.id}
              className='py-2.5 px-2 rounded-xl hover:bg-muted/30 transition-all flex items-center justify-between gap-3 text-xs'
            >
              {/* Left: Trader & Exchange info */}
              <div className='flex items-center gap-2.5 min-w-0'>
                <div
                  className='size-8 rounded-lg flex items-center justify-center font-black text-[10px] shrink-0 border'
                  style={{
                    backgroundColor: `${trade.exchangeColor}15`,
                    borderColor: `${trade.exchangeColor}35`,
                    color: trade.exchangeColor
                  }}
                >
                  {trade.exchange.slice(0, 2).toUpperCase()}
                </div>
                <div className='min-w-0 space-y-0.5'>
                  <div className='flex items-center gap-1.5'>
                    <span className='font-bold text-foreground truncate max-w-[120px] sm:max-w-[150px]'>
                      {trade.traderLabel}
                    </span>
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.2 rounded font-mono ${
                        isBuy
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}
                    >
                      {trade.type}
                    </span>
                  </div>
                  <div className='flex items-center gap-2 text-[10px] text-muted-foreground font-mono'>
                    <span className='font-semibold text-foreground/80'>{trade.pair}</span>
                    <span>•</span>
                    <span>Vol: {trade.volumeFormatted}</span>
                  </div>
                </div>
              </div>

              {/* Right: Commission & Timestamp */}
              <div className='text-right shrink-0 space-y-0.5'>
                <p className='font-black font-mono text-emerald-400 text-xs sm:text-sm'>
                  {trade.commissionF0Formatted}
                </p>
                <div className='flex items-center justify-end gap-1 text-[10px] text-muted-foreground'>
                  <span className='size-1.5 rounded-full bg-emerald-500 inline-block' />
                  <span>{trade.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
