'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export interface Exchange {
  id: string;
  name: string;
  logo: string;
  bgColor: string;
  accentColor: string;
  status: 'active' | 'pending' | 'rejected' | 'none';
  accountsCount: number;
  volumeWeekly: string;
  commissionRate: string;
}

interface ExchangeCardsProps {
  onSelect: (exchangeId: string) => void;
  selectedId?: string;
  tier: string;
}

export const exchangesData: Exchange[] = [
  {
    id: 'exness',
    name: 'Exness',
    logo: 'E',
    bgColor: 'from-amber-500/10 to-amber-600/5',
    accentColor: 'text-amber-500 border-amber-500/30 shadow-amber-500/10',
    status: 'active',
    accountsCount: 3,
    volumeWeekly: '$1,245,600',
    commissionRate: '45%'
  },
  {
    id: 'hfm',
    name: 'HFM',
    logo: 'H',
    bgColor: 'from-red-500/10 to-red-600/5',
    accentColor: 'text-red-500 border-red-500/30 shadow-red-500/10',
    status: 'active',
    accountsCount: 1,
    volumeWeekly: '$420,000',
    commissionRate: '40%'
  },
  {
    id: 'vantage',
    name: 'Vantage',
    logo: 'V',
    bgColor: 'from-blue-500/10 to-blue-600/5',
    accentColor: 'text-blue-500 border-blue-500/30 shadow-blue-500/10',
    status: 'pending',
    accountsCount: 0,
    volumeWeekly: '$0',
    commissionRate: '35%'
  },
  {
    id: 'xm',
    name: 'XM Global',
    logo: 'X',
    bgColor: 'from-emerald-500/10 to-emerald-600/5',
    accentColor: 'text-emerald-500 border-emerald-500/30 shadow-emerald-500/10',
    status: 'none',
    accountsCount: 0,
    volumeWeekly: '$0',
    commissionRate: '42%'
  }
];

export function ExchangeCards({ onSelect, selectedId, tier }: ExchangeCardsProps) {
  return (
    <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full'>
      {exchangesData.map((ex) => {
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
