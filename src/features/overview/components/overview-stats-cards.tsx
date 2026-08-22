'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { OVERVIEW_METRICS, type OverviewPeriod } from '../constants/overview-data';
import { useTranslations } from 'next-intl';

interface OverviewStatsCardsProps {
  period: OverviewPeriod;
}

export function OverviewStatsCards({ period }: OverviewStatsCardsProps) {
  const t = useTranslations('overview.kpi');
  const metrics = OVERVIEW_METRICS[period] || OVERVIEW_METRICS.month;
  const periodLabel = t(`periodsComparison.${period}`);

  return (
    <div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4'>
      {/* Card 1: Total Volume */}
      <Card className='bg-card/40 border border-border/50 p-5 rounded-2xl shadow-sm hover:border-border/90 hover:shadow-md transition-all duration-200 select-none flex flex-col justify-between min-h-[140px] relative overflow-hidden group'>
        <div className='absolute -right-4 -top-4 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition-colors' />
        <div className='flex justify-between items-start w-full relative z-10'>
          <div>
            <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
              {t('totalVolume')}
            </p>
            <p className='text-2xl font-black font-mono text-foreground mt-2 tracking-tight'>
              {metrics.totalVolumeFormatted}
            </p>
          </div>
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-sm'>
            <Icons.trendingUp className='h-5 w-5' />
          </div>
        </div>
        <div className='mt-4 flex items-center justify-between text-[11px] font-bold relative z-10'>
          <span className='text-emerald-400 flex items-center gap-1'>
            <span>↗ +{metrics.volumeGrowth}%</span>
            <span className='text-muted-foreground font-medium'>
              {t('comparedTo', { period: periodLabel })}
            </span>
          </span>
          <span className='text-[10px] font-mono text-muted-foreground bg-muted/40 px-1.5 py-0.5 rounded'>
            USD
          </span>
        </div>
      </Card>

      {/* Card 2: Gross Rebate */}
      <Card className='bg-card/40 border border-border/50 p-5 rounded-2xl shadow-sm hover:border-border/90 hover:shadow-md transition-all duration-200 select-none flex flex-col justify-between min-h-[140px] relative overflow-hidden group'>
        <div className='absolute -right-4 -top-4 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-colors' />
        <div className='flex justify-between items-start w-full relative z-10'>
          <div>
            <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
              {t('grossRebate')}
            </p>
            <p className='text-2xl font-black font-mono text-foreground mt-2 tracking-tight'>
              {metrics.grossRebateFormatted}
            </p>
          </div>
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shadow-sm'>
            <Icons.badgeCheck className='h-5 w-5' />
          </div>
        </div>
        <div className='mt-4 flex items-center justify-between text-[11px] font-bold relative z-10'>
          <span className='text-emerald-400 flex items-center gap-1'>
            <span>↗ +{metrics.grossRebateGrowth}%</span>
            <span className='text-muted-foreground font-medium'>
              {t('comparedTo', { period: periodLabel })}
            </span>
          </span>
          <span className='text-[10px] text-emerald-400/80 font-mono bg-emerald-500/10 px-1.5 py-0.5 rounded'>
            {t('avgRate', { rate: metrics.averageRebateRate })}
          </span>
        </div>
      </Card>

      {/* Card 3: Net Commission Retained */}
      <Card className='bg-card/40 border border-border/50 p-5 rounded-2xl shadow-sm hover:border-border/90 hover:shadow-md transition-all duration-200 select-none flex flex-col justify-between min-h-[140px] relative overflow-hidden group'>
        <div className='absolute -right-4 -top-4 w-24 h-24 bg-primary/5 rounded-full blur-2xl group-hover:bg-primary/10 transition-colors' />
        <div className='flex justify-between items-start w-full relative z-10'>
          <div>
            <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
              {t('netCommission')}
            </p>
            <p className='text-2xl font-black font-mono text-primary mt-2 tracking-tight'>
              {metrics.netCommissionFormatted}
            </p>
          </div>
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shadow-sm'>
            <Icons.wallet className='h-5 w-5' />
          </div>
        </div>
        <div className='mt-4 flex items-center justify-between text-[11px] font-bold relative z-10'>
          <span className='text-primary flex items-center gap-1'>
            <Icons.check className='size-3.5' />
            <span>{t('retainedRate', { rate: metrics.retainedProfitRate })}</span>
          </span>
          <span className='text-[10px] font-medium text-emerald-400'>
            +{metrics.netCommissionGrowth}%
          </span>
        </div>
      </Card>

      {/* Card 4: Network & Affiliates */}
      <Card className='bg-card/40 border border-border/50 p-5 rounded-2xl shadow-sm hover:border-border/90 hover:shadow-md transition-all duration-200 select-none flex flex-col justify-between min-h-[140px] relative overflow-hidden group'>
        <div className='absolute -right-4 -top-4 w-24 h-24 bg-blue-500/5 rounded-full blur-2xl group-hover:bg-blue-500/10 transition-colors' />
        <div className='flex justify-between items-start w-full relative z-10'>
          <div>
            <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
              {t('network')}
            </p>
            <p className='text-2xl font-black font-mono text-foreground mt-2 flex items-baseline gap-1.5 tracking-tight'>
              {metrics.totalAffiliates}
              <span className='text-[13px] font-bold text-muted-foreground lowercase'>
                {t('members')}
              </span>
            </p>
          </div>
          <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-sm'>
            <Icons.teams className='h-5 w-5' />
          </div>
        </div>
        <div className='mt-4 flex items-center justify-between text-[11px] font-bold relative z-10'>
          <span className='text-muted-foreground'>
            F1: <span className='text-blue-400 font-black'>{metrics.f1Count}</span> • F2:{' '}
            <span className='text-blue-400 font-black'>{metrics.f2Count}</span>
          </span>
          <span className='text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded'>
            {t('activeCount', { count: metrics.activeTradersCount })}
          </span>
        </div>
      </Card>
    </div>
  );
}
