'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Icons } from '@/components/icons';
import { EXCHANGE_LEADERBOARD } from '../constants/overview-data';
import { useTranslations } from 'next-intl';

export function ExchangeLeaderboard() {
  const t = useTranslations('overview.leaderboard');
  const tCommon = useTranslations('common');
  const [search, setSearch] = useState('');

  const maxVolume = useMemo(() => {
    return Math.max(...EXCHANGE_LEADERBOARD.map((e) => e.volume30d));
  }, []);

  const filteredExchanges = useMemo(() => {
    if (!search.trim()) return EXCHANGE_LEADERBOARD;
    const q = search.toLowerCase().trim();
    return EXCHANGE_LEADERBOARD.filter(
      (e) => e.name.toLowerCase().includes(q) || e.slug.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <Card className='bg-card/40 border border-border/50 rounded-2xl shadow-xl backdrop-blur-md hover:border-border/80 transition-all duration-200 select-none overflow-hidden'>
      {/* Card Header */}
      <CardHeader className='p-5 border-b border-border/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'>
        <div className='flex flex-col gap-1'>
          <div className='flex items-center gap-2'>
            <div className='p-1.5 rounded-lg bg-amber-500/10 text-amber-500 border border-amber-500/20'>
              <Icons.pro className='size-4' />
            </div>
            <CardTitle className='text-base font-black tracking-tight text-foreground'>
              {t('title')}
            </CardTitle>
          </div>
          <CardDescription className='text-xs text-muted-foreground'>
            {t('subtitle')}
          </CardDescription>
        </div>

        {/* Search & Actions */}
        <div className='flex items-center gap-2.5'>
          <div className='relative w-48 hidden sm:block'>
            <Icons.search className='absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-muted-foreground' />
            <Input
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className='h-8 pl-7 text-xs bg-background/50 rounded-xl border-border/50'
            />
          </div>

          <Link href='/dashboard/exchange-manager'>
            <Button
              variant='outline'
              size='sm'
              className='h-8 px-3 rounded-xl border-border/60 text-xs font-bold gap-1.5 hover:bg-muted/50 hover:text-foreground text-foreground'
            >
              <span>{tCommon('viewAll')}</span>
              <Icons.arrowRight className='size-3.5' />
            </Button>
          </Link>
        </div>
      </CardHeader>

      <CardContent className='p-0 overflow-x-auto'>
        <table className='w-full text-left text-xs border-collapse min-w-[650px]'>
          <thead>
            <tr className='border-b border-border/30 bg-muted/20 text-muted-foreground font-extrabold uppercase text-[10px] tracking-wider'>
              <th className='py-3 px-4'>{t('colExchange')}</th>
              <th className='py-3 px-3'>{t('colStatus')}</th>
              <th className='py-3 px-3 text-right'>{t('colRate')}</th>
              <th className='py-3 px-4 text-right min-w-[140px]'>{t('colVolume')}</th>
              <th className='py-3 px-4 text-right'>{t('colNetRebate')}</th>
              <th className='py-3 px-3 text-center'>{t('colTraders')}</th>
              <th className='py-3 px-4 text-center'>{t('colAction')}</th>
            </tr>
          </thead>
          <tbody className='divide-y divide-border/20'>
            {filteredExchanges.map((ex, index) => {
              const volumePercent = Math.round((ex.volume30d / maxVolume) * 100);

              return (
                <tr key={ex.id} className='hover:bg-muted/30 transition-colors group'>
                  {/* Exchange Name & Logo */}
                  <td className='py-3.5 px-4'>
                    <div className='flex items-center gap-3'>
                      <span className='font-mono text-xs font-black text-muted-foreground/60 w-4'>
                        #{index + 1}
                      </span>
                      <div
                        className='size-9 rounded-xl flex items-center justify-center font-black text-xs shadow-sm shrink-0 border'
                        style={{
                          backgroundColor: `${ex.color}15`,
                          borderColor: `${ex.color}35`,
                          color: ex.color
                        }}
                      >
                        {ex.logo}
                      </div>
                      <div>
                        <p className='font-black text-foreground text-sm group-hover:text-primary transition-colors'>
                          {ex.name}
                        </p>
                        <p className='text-[10px] font-mono text-muted-foreground'>F0 Master</p>
                      </div>
                    </div>
                  </td>

                  {/* Status */}
                  <td className='py-3.5 px-3'>
                    <span className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-500/10 border border-emerald-500/25 text-emerald-400'>
                      <span className='size-1.5 rounded-full bg-emerald-500 animate-pulse' />
                      {t('liveApi')}
                    </span>
                  </td>

                  {/* Rebate Rate */}
                  <td className='py-3.5 px-3 text-right font-mono font-black text-foreground text-sm'>
                    {ex.rebateRate}%
                  </td>

                  {/* Volume 30d with Visual Progress Bar */}
                  <td className='py-3.5 px-4 text-right font-mono'>
                    <p className='font-black text-foreground text-sm'>{ex.volumeFormatted}</p>
                    <div className='w-full bg-muted/40 h-1.5 rounded-full overflow-hidden mt-1'>
                      <div
                        className='h-full rounded-full transition-all duration-500'
                        style={{
                          width: `${volumePercent}%`,
                          backgroundColor: ex.color
                        }}
                      />
                    </div>
                  </td>

                  {/* Commission Earned */}
                  <td className='py-3.5 px-4 text-right font-mono'>
                    <p className='font-black text-emerald-400 text-sm'>{ex.commissionFormatted}</p>
                    <p className='text-[10px] text-emerald-400 font-bold'>+{ex.growth}%</p>
                  </td>

                  {/* Traders Count */}
                  <td className='py-3.5 px-3 text-center font-mono font-bold text-muted-foreground'>
                    <span className='bg-muted/40 px-2.5 py-1 rounded-md text-foreground font-black text-xs'>
                      {ex.tradersCount}
                    </span>
                  </td>

                  {/* Action */}
                  <td className='py-3.5 px-4 text-center'>
                    <Link
                      href={`/dashboard/exchange-manager?exchange=${ex.slug}`}
                      aria-label={`${t('manage')} ${ex.name}`}
                    >
                      <Button
                        variant='ghost'
                        size='sm'
                        aria-label={`${t('manage')} ${ex.name}`}
                        className='h-8 px-2.5 rounded-lg text-xs font-bold text-primary hover:text-primary hover:bg-primary/10 gap-1'
                      >
                        <span>{t('manage')}</span>
                        <Icons.chevronRight className='size-3.5' />
                      </Button>
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
