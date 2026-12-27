'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { findTraders, isSearchable } from '../branch-search';
import { useNetworkSearch } from '../hooks';
import type { BranchTrader } from '../types';
import { BranchTradersTable } from './branch-traders-table';

interface BranchTradersCardProps {
  traders: BranchTrader[];
}

/** The F1's traders as one flat list. */
export function BranchTradersCard({ traders }: BranchTradersCardProps) {
  const t = useTranslations('network.branch.traders');
  const [query, setQuery] = useNetworkSearch();

  return (
    <ZCard span={8} className='self-start' aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          isSearchable(traders) && (
            <div className='relative w-[240px] max-[700px]:w-full'>
              <span className='text-z-muted pointer-events-none absolute inset-y-0 left-[13px] flex items-center'>
                <Icons.zSearch size={16} />
              </span>
              <input
                type='search'
                value={query}
                aria-label={t('searchAria')}
                placeholder={t('searchPlaceholder')}
                onChange={(e) => void setQuery(e.target.value)}
                className={cn(zFieldClass, 'h-10 pl-10 text-sm')}
              />
            </div>
          )
        }
      />
      <ZCardBody className='pt-3'>
        {traders.length === 0 ? (
          <p className='text-z-muted m-0 py-6 text-center text-[13px]'>{t('none')}</p>
        ) : (
          <BranchTradersTable traders={findTraders(traders, query)} query={query} />
        )}
      </ZCardBody>
    </ZCard>
  );
}
