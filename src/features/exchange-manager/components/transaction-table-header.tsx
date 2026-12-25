'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { PERIOD_FILTERS, TRANSACTION_SIMULATOR_ENABLED } from '../constants';
import type { Period } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

interface TransactionTableHeaderProps {
  period: Period;
  searchQuery: string;
  isSimulating: boolean;
  onToggleSimulation: () => void;
  onPeriodChange: (period: Period) => void;
  onSearchChange: (query: string) => void;
}

export function TransactionTableHeader({
  period,
  searchQuery,
  isSimulating,
  onToggleSimulation,
  onPeriodChange,
  onSearchChange
}: TransactionTableHeaderProps) {
  const t = useTranslations('exchange.transactionTable');

  return (
    <CardHeader className='p-3.5 sm:p-4 pb-3 border-b border-border/40 shrink-0 space-y-3'>
      <div className='flex flex-wrap items-center justify-between gap-2.5'>
        <div className='flex items-center gap-2 min-w-0'>
          <div className='min-w-0'>
            <CardTitle className='text-sm sm:text-base font-black text-foreground flex items-center gap-2 flex-wrap'>
              <span className='flex items-center gap-1.5 shrink-0'>
                <Icons.history className='size-4 text-primary shrink-0' />
                {t('title')}
              </span>

              {TRANSACTION_SIMULATOR_ENABLED && (
                <button
                  type='button'
                  onClick={onToggleSimulation}
                  className={cn(
                    TOUCH_TARGET,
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

        <div className='flex items-center gap-1 bg-muted/30 p-1 rounded-xl border border-border/40 shrink-0 ml-auto'>
          {PERIOD_FILTERS.map(({ value, labelKey }) => (
            <button
              key={value}
              onClick={() => onPeriodChange(value)}
              className={cn(
                TOUCH_TARGET,
                'px-2.5 max-[400px]:px-2 py-1 rounded-lg text-[11px] font-extrabold transition-all duration-200',
                period === value
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/40'
              )}
            >
              {t(labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div className='flex items-center gap-2 w-full'>
        <div className='relative flex items-center w-full'>
          <Icons.search className='absolute left-3.5 size-4 text-muted-foreground/60' />
          <input
            type='text'
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('searchPlaceholder')}
            aria-label={t('searchPlaceholder')}
            className='w-full h-10 pointer-coarse:min-h-11 bg-muted/30 hover:bg-muted/40 border border-border/60 pl-10 pr-10 text-xs sm:text-sm pointer-coarse:text-base font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/60 transition-all placeholder:text-muted-foreground/50 text-foreground shadow-xs'
          />
          {searchQuery && (
            <button
              type='button'
              onClick={() => onSearchChange('')}
              className={cn(
                TOUCH_TARGET,
                'absolute right-3 p-1 text-muted-foreground/60 hover:text-foreground rounded-lg transition-colors'
              )}
            >
              <Icons.close className='size-4' />
            </button>
          )}
        </div>
      </div>
    </CardHeader>
  );
}
