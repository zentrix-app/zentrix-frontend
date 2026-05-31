'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import type { ExchangeCard } from '@/constants/exchange-manager';

interface ExchangeCardsProps {
  exchanges?: ExchangeCard[];
  onSelect: (exchangeId: string) => void;
  selectedId?: string;
  tier: string;
  isLoading?: boolean;
}

function ExchangeCardSkeleton() {
  return (
    <Card className='bg-card/40 border border-border/50 overflow-hidden backdrop-blur-md rounded-2xl'>
      <CardContent className='p-6 space-y-4'>
        <div className='flex justify-between items-start'>
          <Skeleton className='h-12 w-12 rounded-xl' />
          <Skeleton className='h-5 w-16 rounded-md' />
        </div>
        <div className='space-y-1'>
          <Skeleton className='h-5 w-24' />
          <Skeleton className='h-4 w-32' />
        </div>
        <div className='pt-3 border-t border-border/40'>
          <Skeleton className='h-4 w-full' />
        </div>
      </CardContent>
    </Card>
  );
}

export function ExchangeCards({
  exchanges,
  onSelect,
  selectedId,
  tier,
  isLoading
}: ExchangeCardsProps) {
  if (isLoading) {
    return (
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full'>
        {Array.from({ length: 4 }).map((_, i) => (
          <ExchangeCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  const cards = exchanges ?? [];

  return (
    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full'>
      {cards.map((ex) => {
        const isSelected = selectedId === ex.id;
        return (
          <Card
            key={ex.id}
            onClick={() => onSelect(ex.id)}
            className={cn(
              'group cursor-pointer bg-card/40 border border-border/50 hover:border-border transition-all duration-300 relative overflow-hidden backdrop-blur-md rounded-2xl select-none',
              isSelected
                ? 'ring-2 ring-primary border-transparent scale-[1.02] shadow-xl'
                : 'hover:scale-[1.01] hover:shadow-lg'
            )}
          >
            {/* Ambient Background Gradient Glow on Hover */}
            <div
              className={cn(
                'absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none -z-10',
                ex.bgColor
              )}
            />

            <CardContent className='p-6 space-y-4'>
              {/* Header inside card */}
              <div className='flex justify-between items-start'>
                <div
                  className={cn(
                    'h-12 w-12 rounded-xl flex items-center justify-center font-black text-xl border shadow-inner transition-all duration-300',
                    ex.accentColor,
                    isSelected ? 'bg-background scale-105' : 'bg-muted/40 group-hover:bg-background'
                  )}
                >
                  {ex.logo}
                </div>

                <div className='flex flex-col items-end gap-1'>
                  {ex.status === 'active' && (
                    <Badge className='bg-primary/10 border-primary/20 text-primary border text-[10px] font-bold tracking-wider rounded-md'>
                      ACTIVE
                    </Badge>
                  )}
                  {ex.status === 'pending' && (
                    <Badge
                      variant='secondary'
                      className='bg-amber-500/10 border-amber-500/20 text-amber-500 border text-[10px] font-bold tracking-wider rounded-md'
                    >
                      PENDING
                    </Badge>
                  )}
                  {(ex.status === 'none' || ex.status === 'rejected') && (
                    <Badge
                      variant='outline'
                      className='text-[10px] font-bold tracking-wider rounded-md text-muted-foreground/60'
                    >
                      INACTIVE
                    </Badge>
                  )}
                </div>
              </div>

              {/* Title & Stats */}
              <div className='space-y-1'>
                <h4 className='text-base font-extrabold tracking-tight text-foreground group-hover:text-primary transition-colors'>
                  {ex.name}
                </h4>
                <p className='text-xs text-muted-foreground font-medium'>
                  Hoa hồng giao kèo:{' '}
                  <span className='font-bold text-foreground font-mono'>{ex.commissionRate}</span>
                </p>
              </div>

              {/* Volume stats if active */}
              {ex.status === 'active' ? (
                <div className='grid grid-cols-2 gap-2 pt-3 border-t border-border/40 text-xs font-semibold'>
                  <div className='space-y-0.5'>
                    <span className='text-[9px] text-muted-foreground uppercase tracking-wider block'>
                      Liên kết
                    </span>
                    <span className='text-foreground font-mono'>{ex.accountsCount} TK</span>
                  </div>
                  <div className='space-y-0.5 text-right'>
                    <span className='text-[9px] text-muted-foreground uppercase tracking-wider block'>
                      Volume tuần
                    </span>
                    <span className='text-foreground font-mono'>{ex.volumeWeekly}</span>
                  </div>
                </div>
              ) : (
                <div className='pt-3 border-t border-border/40 flex items-center gap-1.5 text-xs font-bold text-muted-foreground/50'>
                  <Icons.info className='size-4 shrink-0' />
                  <span>Chưa kết nối giao dịch</span>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
