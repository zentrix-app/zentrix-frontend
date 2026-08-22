'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ExchangeCard } from '../constants';
import { useTranslations } from 'next-intl';

interface ExchangeCardsProps {
  exchanges?: ExchangeCard[];
  onSelect: (exchangeId: string) => void;
  selectedId?: string;
  isLoading?: boolean;
}

function ExchangeCardSkeleton() {
  return (
    <Card className='bg-card/40 border border-border/50 rounded-xl p-4 space-y-3'>
      <div className='flex items-center justify-between'>
        <Skeleton className='size-10 rounded-lg' />
        <Skeleton className='h-5 w-16 rounded-md' />
      </div>
      <div className='space-y-1.5'>
        <Skeleton className='h-5 w-28' />
        <Skeleton className='h-4 w-20' />
      </div>
      <div className='pt-2 border-t border-border/30'>
        <Skeleton className='h-8 w-full rounded-lg' />
      </div>
    </Card>
  );
}

export function ExchangeCards({ exchanges, onSelect, selectedId, isLoading }: ExchangeCardsProps) {
  const t = useTranslations('exchange.selector');
  const tCommon = useTranslations('common');

  if (isLoading) {
    return (
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full'>
        {Array.from({ length: 8 }).map((_, i) => (
          <ExchangeCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const cards = exchanges ?? [];

  if (cards.length === 0) {
    return (
      <div className='flex flex-col items-center justify-center p-12 bg-card/20 border border-border/40 rounded-2xl text-center space-y-2'>
        <div className='size-10 rounded-xl bg-muted/40 flex items-center justify-center text-muted-foreground'>
          <Icons.search className='size-5' />
        </div>
        <h4 className='text-sm font-bold text-foreground'>{t('noBrokersFound')}</h4>
        <p className='text-xs text-muted-foreground'>{t('noBrokersFoundDesc')}</p>
      </div>
    );
  }

  return (
    <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full'>
      {cards.map((ex) => {
        const isSelected = selectedId === ex.id;
        const isActive = ex.status === 'active';
        const isPending = ex.status === 'pending';

        return (
          <div
            key={ex.id}
            className={cn(
              'group rounded-xl border border-border/50 bg-card/40 hover:bg-card/70 hover:border-border/90 p-4 transition-all duration-200 flex flex-col justify-between select-none shadow-xs',
              isSelected ? 'ring-2 ring-primary border-transparent' : ''
            )}
          >
            <div className='space-y-3.5'>
              {/* Header: Logo, Name & Status Badge */}
              <div className='flex items-start justify-between gap-2'>
                <div className='flex items-center gap-3 min-w-0'>
                  {/* Exchange Logo */}
                  <div
                    className='size-10 rounded-xl flex items-center justify-center font-black text-sm border shrink-0 shadow-xs'
                    style={{
                      backgroundColor: `${ex.accentColor ? '' : ''}`,
                      color: isActive ? '#00FF7F' : '#94A3B8'
                    }}
                  >
                    <span
                      className='size-10 rounded-xl flex items-center justify-center font-black text-sm'
                      style={{
                        backgroundColor: isActive
                          ? 'rgba(0, 255, 127, 0.08)'
                          : 'rgba(255, 255, 255, 0.04)',
                        border: isActive
                          ? '1px solid rgba(0, 255, 127, 0.25)'
                          : '1px solid rgba(255, 255, 255, 0.08)'
                      }}
                    >
                      {ex.logo}
                    </span>
                  </div>

                  {/* Name & Type */}
                  <div className='min-w-0'>
                    <h4 className='text-base font-bold text-foreground group-hover:text-primary transition-colors truncate'>
                      {ex.name}
                    </h4>
                    <span className='text-[11px] text-muted-foreground font-medium block'>
                      {isActive ? 'F0 Master' : 'Đối tác liên kết'}
                    </span>
                  </div>
                </div>

                {/* Status Indicator */}
                <div className='shrink-0'>
                  {isActive && (
                    <span className='inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'>
                      <span className='size-1.5 rounded-full bg-emerald-500 animate-pulse' />
                      Live
                    </span>
                  )}
                  {isPending && (
                    <span className='inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/25'>
                      <Icons.clock className='size-2.5' />
                      {tCommon('pending')}
                    </span>
                  )}
                  {!isActive && !isPending && (
                    <span className='px-2 py-0.5 rounded-md text-[10px] font-medium text-muted-foreground/80 bg-muted/30 border border-border/30'>
                      {tCommon('inactive')}
                    </span>
                  )}
                </div>
              </div>

              {/* Metrics Grid Box */}
              <div className='grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-muted/20 border border-border/30 text-xs'>
                <div className='space-y-0.5'>
                  <span className='text-[10px] text-muted-foreground uppercase font-medium block'>
                    Hoàn phí
                  </span>
                  <span className='font-bold font-mono text-primary text-sm'>
                    {ex.commissionRate}
                  </span>
                </div>
                <div className='space-y-0.5 text-right'>
                  <span className='text-[10px] text-muted-foreground uppercase font-medium block'>
                    Volume tuần
                  </span>
                  <span className='font-bold font-mono text-foreground text-xs sm:text-sm truncate block'>
                    {isActive ? ex.volumeWeekly : '$0'}
                  </span>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className='pt-3 border-t border-border/20 mt-3'>
              {isActive ? (
                <Button
                  onClick={() => onSelect(ex.id)}
                  variant='outline'
                  size='sm'
                  className='w-full h-8.5 rounded-lg text-xs font-semibold gap-1.5 hover:bg-primary hover:text-primary-foreground hover:border-primary transition-all text-foreground border-border/60'
                >
                  <span>{t('manageNetwork')}</span>
                  <Icons.arrowRight className='size-3.5' />
                </Button>
              ) : (
                <Link
                  href={`/dashboard/exchange-manager/link?broker=${ex.id}`}
                  className='w-full block'
                >
                  <Button
                    variant='outline'
                    size='sm'
                    className='w-full h-8.5 rounded-lg text-xs font-semibold gap-1.5 hover:bg-muted/50 text-foreground border-border/60'
                  >
                    <span>{t('connectApi')}</span>
                    <Icons.link className='size-3.5 text-primary' />
                  </Button>
                </Link>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
