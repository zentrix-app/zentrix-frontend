'use client';

import * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  ZAvatar,
  ZBar,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZPill,
  ZTable,
  ZTd,
  ZTh,
  zFieldClass,
  zText
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { BranchTrader } from '../api/types';
import { foldText } from '../lib/format';

interface BranchTradersCardProps {
  traders: BranchTrader[];
  total: number;
}

export function BranchTradersCard({ traders, total }: BranchTradersCardProps) {
  const t = useTranslations('network.branch.traders');
  const [query, setQuery] = React.useState('');

  const needle = foldText(query);
  const visible = needle ? traders.filter((tr) => foldText(tr.name).includes(needle)) : traders;
  const maxLots = Math.max(0, ...traders.map((tr) => tr.lots));

  return (
    <ZCard span={8} className='self-start' aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          <div className='relative w-[240px] max-[700px]:w-full'>
            <span className='text-z-muted pointer-events-none absolute top-[11px] left-[13px]'>
              <Icons.zSearch size={16} />
            </span>
            <input
              type='search'
              value={query}
              aria-label={t('searchAria')}
              placeholder={t('searchPlaceholder')}
              onChange={(e) => setQuery(e.target.value)}
              className={cn(zFieldClass, 'h-10 pl-10 text-sm')}
            />
          </div>
        }
      />
      <ZCardBody className='gap-0'>
        <div className='-mx-6'>
          <ZTable>
            <thead>
              <tr>
                <ZTh>{t('trader')}</ZTh>
                <ZTh>{t('lot')}</ZTh>
                <ZTh align='right'>{t('branchReceived')}</ZTh>
                <ZTh align='right'>{t('traderReceived')}</ZTh>
                <ZTh align='right'>{t('youKeep')}</ZTh>
                <ZTh>{t('status')}</ZTh>
              </tr>
            </thead>
            <tbody>
              {visible.map((tr) => (
                <tr key={tr.id} className={cn(tr.tradeId && 'relative')}>
                  <ZTd>
                    <span className='flex min-w-0 items-center gap-2.5'>
                      <ZAvatar initials={tr.initials} tone={tr.tone} size='sm' />
                      {tr.tradeId ? (
                        <Link
                          href={`${ROUTES.DASHBOARD.TRADES}/${tr.tradeId}`}
                          className="text-z-fg hover:text-z-fg text-[13px] font-medium after:absolute after:inset-0 after:content-['']"
                        >
                          {tr.name}
                        </Link>
                      ) : (
                        <span className='text-[13px] font-medium'>{tr.name}</span>
                      )}
                      {tr.isNew && (
                        <ZPill tone='info' className='h-5 text-[11px]'>
                          {t('new')}
                        </ZPill>
                      )}
                    </span>
                  </ZTd>
                  <ZTd>
                    <span className='flex min-w-[140px] items-center gap-2'>
                      <ZBar
                        className='flex-1'
                        value={maxLots > 0 ? Math.floor((tr.lots / maxLots) * 100) : 0}
                        color='var(--z-info)'
                      />
                      <span className='num text-z-muted w-12 text-right text-[11px]'>
                        {formatAmount(tr.lots)}
                      </span>
                    </span>
                  </ZTd>
                  <ZTd align='right' className='text-[13px]'>
                    {formatAmount(tr.branchReceived)}
                  </ZTd>
                  <ZTd align='right' className='text-[13px]'>
                    {formatAmount(tr.traderReceived)}
                  </ZTd>
                  <ZTd align='right' className='text-[13px] font-semibold'>
                    {formatAmount(tr.youKeep)}
                  </ZTd>
                  <ZTd>
                    {tr.hasTrades ? (
                      <ZPill tone='up' dot className='h-5 text-[11px]'>
                        {t('active')}
                      </ZPill>
                    ) : (
                      <ZPill tone='neu' dot className='h-5 text-[11px]'>
                        {t('idle')}
                      </ZPill>
                    )}
                  </ZTd>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <ZTd colSpan={6} className='text-z-muted py-8 text-center text-[13px]'>
                    {t('empty', { query: query.trim() })}
                  </ZTd>
                </tr>
              )}
            </tbody>
          </ZTable>
        </div>
        <div className='border-z-line-soft flex flex-wrap items-center justify-between gap-2 border-t pt-3'>
          <span className='text-z-muted text-[11px]'>{t('meta')}</span>
          <Link
            href={ROUTES.DASHBOARD.NETWORK}
            className={cn(zText.link, 'text-[12px] font-semibold')}
          >
            {t('viewAll', { count: total })}
          </Link>
        </div>
      </ZCardBody>
    </ZCard>
  );
}
