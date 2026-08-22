'use client';

import React from 'react';
import Link from 'next/link';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { type OverviewPeriod } from '../constants/overview-data';
import { useUser } from '@clerk/nextjs';
import { useTranslations } from 'next-intl';

interface OverviewHeaderProps {
  period: OverviewPeriod;
  onPeriodChange: (p: OverviewPeriod) => void;
  lastUpdated: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

export function OverviewHeader({
  period,
  onPeriodChange,
  lastUpdated,
  onRefresh,
  isRefreshing
}: OverviewHeaderProps) {
  const { user } = useUser();
  const t = useTranslations('overview');
  const tCommon = useTranslations('common');
  const userName = user?.firstName || 'Nguyễn Văn Thắng';

  const periodTabs: { value: OverviewPeriod; label: string }[] = [
    { value: 'day', label: t('periods.day') },
    { value: 'week', label: t('periods.week') },
    { value: 'month', label: t('periods.month') },
    { value: 'quarter', label: t('periods.quarter') },
    { value: 'year', label: t('periods.year') }
  ];

  return (
    <div className='flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between w-full'>
      {/* 1. Title, Greeting & Live Status */}
      <div className='space-y-1.5'>
        <div className='flex items-center gap-3 flex-wrap'>
          <h2 className='text-2xl sm:text-3xl font-black tracking-tight text-foreground'>
            {t('title')}
          </h2>
          <span className='inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shadow-sm'>
            <span className='relative flex h-2 w-2'>
              <span className='animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75'></span>
              <span className='relative inline-flex rounded-full h-2 w-2 bg-emerald-500'></span>
            </span>
            {t('liveStatus')}
          </span>
          <span className='px-2.5 py-0.5 rounded-md text-xs font-black font-mono bg-primary/10 text-primary border border-primary/20'>
            {t('tierMaster')}
          </span>
        </div>

        <div className='flex items-center gap-2 text-xs text-muted-foreground font-medium flex-wrap'>
          <span>{t('welcome', { name: userName })}</span>
          <span>•</span>
          <span>{t('subtitle')}</span>
          <span className='hidden sm:inline'>•</span>
          <span
            className='hidden sm:inline text-muted-foreground/80 font-mono text-[11px] bg-muted/30 px-2 py-0.5 rounded-md'
            suppressHydrationWarning
          >
            {lastUpdated ? t('updatedAt', { time: lastUpdated }) : '...'}
          </span>
        </div>
      </div>

      {/* 2. Controls: Timeframe Filter Tabs + Action Buttons */}
      <div className='flex flex-wrap items-center gap-2.5 shrink-0'>
        {/* Period Filter Tabs */}
        <div className='flex items-center bg-muted/40 p-1 rounded-2xl border border-border/50 shadow-inner'>
          {periodTabs.map((tab) => {
            const isActive = period === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => onPeriodChange(tab.value)}
                className={`px-3 py-1.5 text-xs font-black rounded-xl transition-all ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Refresh Button */}
        {onRefresh && (
          <Button
            variant='outline'
            size='sm'
            onClick={onRefresh}
            disabled={isRefreshing}
            className='h-10 px-3 rounded-xl border-border/60 text-xs font-bold gap-1.5 hover:bg-muted/50 text-foreground active:scale-95 transition-all'
            title='Làm mới dữ liệu từ máy chủ'
          >
            <Icons.refresh
              className={`size-3.5 ${isRefreshing ? 'animate-spin text-primary' : ''}`}
            />
            <span className='hidden sm:inline'>
              {isRefreshing ? tCommon('loading') : tCommon('refresh')}
            </span>
          </Button>
        )}

        {/* Quick Link to Exchange Manager */}
        <Link href='/dashboard/exchange-manager'>
          <Button
            variant='outline'
            size='sm'
            className='h-10 px-3.5 rounded-xl border-border/60 text-xs font-bold gap-1.5 hover:border-primary/40 hover:bg-primary/5 text-foreground'
          >
            <Icons.layoutGrid className='size-4 text-primary' />
            <span>{t('manageBrokers')}</span>
          </Button>
        </Link>

        {/* Quick Link to Payouts / Withdrawal */}
        <Link href='/dashboard/withdrawal'>
          <Button
            size='sm'
            className='h-10 px-4 rounded-xl text-xs font-black gap-1.5 shadow-lg shadow-primary/20 bg-primary text-primary-foreground hover:bg-primary/90 active:scale-95 transition-all'
          >
            <Icons.wallet className='size-4' />
            <span>{t('withdrawCommission')}</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
