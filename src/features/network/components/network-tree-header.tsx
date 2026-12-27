'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton, zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { TOUCH_TARGET } from '@/lib/touch-target';

export interface NetworkTreeHeaderProps {
  searchId: string;
  query: string;
  onQueryChange: (query: string) => void;
  matched: number;
  people: number;
  allOpen: boolean;
  onToggleAll: () => void;
}

export function NetworkTreeHeader({
  searchId,
  query,
  onQueryChange,
  matched,
  people,
  allOpen,
  onToggleAll
}: NetworkTreeHeaderProps) {
  const t = useTranslations('network');

  return (
    <div className='flex flex-wrap items-center gap-2.5'>
      <div className='relative min-w-0 flex-[1_1_200px]'>
        <span className='text-z-muted pointer-events-none absolute inset-y-0 left-[13px] flex items-center'>
          <Icons.zSearch size={16} />
        </span>
        <input
          id={searchId}
          type='search'
          value={query}
          aria-label={t('tree.searchAria')}
          placeholder={t('tree.searchPlaceholder')}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && query) {
              e.preventDefault();
              onQueryChange('');
            }
          }}
          className={cn(
            zFieldClass,
            'h-10 pl-10 text-sm [&::-webkit-search-cancel-button]:appearance-none',
            query ? 'pr-[104px]' : 'pr-3.5'
          )}
        />
        {query && (
          <span className='absolute inset-y-0 right-1.5 flex items-center gap-1'>
            <span aria-live='polite' className='num text-z-muted text-[11px] whitespace-nowrap'>
              {t('tree.resultCount', { matched, total: people })}
            </span>
            <button
              type='button'
              aria-label={t('tree.clearSearch')}
              onClick={() => onQueryChange('')}
              className={cn(
                TOUCH_TARGET,
                'text-z-muted hover:bg-z-hover hover:text-z-fg focus-visible:outline-z-primary inline-flex size-7 cursor-pointer items-center justify-center rounded-lg focus-visible:outline-2'
              )}
            >
              <Icons.close size={14} />
            </button>
          </span>
        )}
      </div>
      <ZButton size='sm' className='ml-auto' onClick={onToggleAll}>
        <Icons.chevronsDown
          size={15}
          className={cn(
            'transition-transform duration-200 motion-reduce:transition-none',
            allOpen && 'rotate-180'
          )}
        />
        {allOpen ? t('tree.collapseAll') : t('tree.expandAll')}
      </ZButton>
    </div>
  );
}
