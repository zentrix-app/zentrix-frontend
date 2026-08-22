'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { brokerService } from '@/lib/services';
import { ExchangeCards } from './exchange-cards';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Icons } from '@/components/icons';
import type { ExchangeCard } from '../constants';
import { useTranslations } from 'next-intl';

interface ExchangeSelectorProps {
  selectedExchangeId: string | null;
  onSelectExchange: (id: string) => void;
  onOpenLinkModal?: () => void;
}
type CategoryTab = 'all' | 'connected' | 'crypto' | 'forex';

export function ExchangeSelector({ selectedExchangeId, onSelectExchange }: ExchangeSelectorProps) {
  const t = useTranslations('exchange.selector');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryTab, setCategoryTab] = useState<CategoryTab>('all');

  const { isLoading, data } = useQuery({
    queryKey: ['brokers', 'list'],
    queryFn: () => brokerService.getBrokers()
  });

  const exchangesCards: ExchangeCard[] = data?.exchangesCards || [];

  // Summary Metrics calculations
  const totalActive = exchangesCards.filter((e) => e.status === 'active').length;
  const totalAccounts = exchangesCards.reduce((acc, curr) => acc + (curr.accountsCount || 0), 0);

  // Filtered Cards
  const filteredExchanges = useMemo(() => {
    return exchangesCards.filter((ex) => {
      const matchesSearch =
        ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        ex.id.toLowerCase().includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (categoryTab === 'all') return true;
      if (categoryTab === 'connected') return ex.status === 'active';
      if (categoryTab === 'crypto') {
        return ['binance', 'bybit', 'okx', 'bingx'].includes(ex.id.toLowerCase());
      }
      if (categoryTab === 'forex') {
        return ['exness', 'xm', 'vantage', 'hfm'].includes(ex.id.toLowerCase());
      }

      return true;
    });
  }, [exchangesCards, searchQuery, categoryTab]);

  return (
    <div className='space-y-4 animate-in fade-in duration-300 w-full'>
      {/* 1. Sleek Financial Summary Strip */}
      <div className='grid grid-cols-2 sm:grid-cols-4 gap-3 bg-card/30 p-3 rounded-xl border border-border/40 text-xs'>
        <div className='space-y-0.5'>
          <span className='text-[10px] text-muted-foreground uppercase font-semibold block'>
            {t('liveBrokers')}
          </span>
          <p className='text-base sm:text-lg font-bold font-mono text-foreground'>
            {totalActive} / {exchangesCards.length}
            <span className='text-xs font-normal text-muted-foreground ml-1'>kết nối</span>
          </p>
        </div>

        <div className='space-y-0.5'>
          <span className='text-[10px] text-muted-foreground uppercase font-semibold block'>
            {t('weeklyVolume')}
          </span>
          <p className='text-base sm:text-lg font-bold font-mono text-emerald-400'>$4,848,150</p>
        </div>

        <div className='space-y-0.5'>
          <span className='text-[10px] text-muted-foreground uppercase font-semibold block'>
            {t('connectedAccounts')}
          </span>
          <p className='text-base sm:text-lg font-bold font-mono text-foreground'>
            {totalAccounts}{' '}
            <span className='text-xs font-normal text-muted-foreground'>tài khoản</span>
          </p>
        </div>

        <div className='space-y-0.5'>
          <span className='text-[10px] text-muted-foreground uppercase font-semibold block'>
            {t('avgRebate')}
          </span>
          <p className='text-base sm:text-lg font-bold font-mono text-primary'>44.5%</p>
        </div>
      </div>

      {/* 2. Search & Category Filters Toolbar */}
      <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card/30 p-2.5 rounded-xl border border-border/40'>
        {/* Search */}
        <div className='relative flex-1 max-w-xs'>
          <Icons.search className='absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground' />
          <Input
            placeholder={t('searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className='pl-8 h-8.5 rounded-lg bg-background/50 border-border/50 text-xs font-medium focus-visible:ring-primary'
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className='absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground'
            >
              <Icons.close className='size-3' />
            </button>
          )}
        </div>

        {/* Category Tabs & Link Button */}
        <div className='flex flex-wrap items-center gap-2'>
          <div className='flex items-center bg-muted/40 p-0.5 rounded-lg border border-border/40 text-xs font-semibold'>
            <button
              type='button'
              onClick={() => setCategoryTab('all')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                categoryTab === 'all'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Tất cả ({exchangesCards.length})
            </button>
            <button
              type='button'
              onClick={() => setCategoryTab('connected')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                categoryTab === 'connected'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Đã kết nối ({totalActive})
            </button>
            <button
              type='button'
              onClick={() => setCategoryTab('crypto')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                categoryTab === 'crypto'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Crypto
            </button>
            <button
              type='button'
              onClick={() => setCategoryTab('forex')}
              className={`px-2.5 py-1 rounded-md transition-all ${
                categoryTab === 'forex'
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Forex
            </button>
          </div>

          <Link href='/dashboard/exchange-manager/link'>
            <Button
              size='sm'
              className='h-8.5 px-3 rounded-lg text-xs font-bold gap-1 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs shrink-0'
            >
              <Icons.add className='size-3.5' />
              <span>{t('linkNewBroker')}</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* 3. Cards Grid */}
      <ExchangeCards
        exchanges={filteredExchanges}
        onSelect={onSelectExchange}
        selectedId={selectedExchangeId || undefined}
        isLoading={isLoading}
      />
    </div>
  );
}
