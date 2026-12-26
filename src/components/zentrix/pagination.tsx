'use client';

import type * as React from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ZButton } from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import type { PaginationMeta } from '@/lib/services/service-types';
import { cn } from '@/lib/utils';
import { pageWindow } from './pagination-window';

const PHONE_HIDDEN = 'max-[700px]:hidden';

interface ZPaginationProps {
  pagination?: PaginationMeta | null;
  onPageChange?: (page: number) => void;
  getHref?: (page: number) => string;
  // Both are needed to offer a choice of rows per page
  pageSizes?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  className?: string;
}

const count = (value: number) => formatAmount(value, 0);

export function ZPagination({
  pagination,
  onPageChange,
  getHref,
  pageSizes,
  onPageSizeChange,
  className
}: ZPaginationProps) {
  const t = useTranslations('pagination');

  if (!pagination || pagination.total_items <= 0 || pagination.total_pages < 1) return null;

  const { total_pages: totalPages, total_items: totalItems, page_size: pageSize } = pagination;
  const page = Math.min(pagination.page, totalPages);

  function renderPage(
    target: number,
    content: React.ReactNode,
    props: Pick<
      React.ComponentProps<typeof ZButton>,
      'className' | 'variant' | 'aria-label' | 'aria-current'
    > = {}
  ) {
    const enabled = target >= 1 && target <= totalPages;
    if (enabled && getHref) {
      return (
        <ZButton asChild size='sm' {...props}>
          <Link href={getHref(target)} prefetch={false}>
            {content}
          </Link>
        </ZButton>
      );
    }
    return (
      <ZButton
        type='button'
        size='sm'
        disabled={!enabled}
        onClick={() => onPageChange?.(target)}
        {...props}
      >
        {content}
      </ZButton>
    );
  }

  return (
    <div
      className={cn(
        'border-z-line flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3',
        className
      )}
    >
      <div className='flex flex-wrap items-center gap-3 max-[700px]:w-full max-[700px]:justify-between'>
        <span className='num text-z-muted text-[12px]'>
          {t('summary', {
            from: count((page - 1) * pageSize + 1),
            to: count(Math.min(page * pageSize, totalItems)),
            total: count(totalItems)
          })}
        </span>
        {pageSizes && onPageSizeChange && totalItems > pageSizes[0] && (
          <Select
            value={String(pageSize)}
            onValueChange={(value) => onPageSizeChange(Number(value))}
          >
            <SelectTrigger aria-label={t('sizeAria')} className='h-8 w-[104px] text-[12px]'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizes.map((size) => (
                <SelectItem key={size} value={String(size)}>
                  {t('size', { size })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label={t('ariaLabel')}
          className='flex items-center gap-1.5 max-[700px]:w-full max-[700px]:justify-between'
        >
          {renderPage(
            page - 1,
            <>
              <Icons.chevronLeft size={14} />
              {t('previous')}
            </>
          )}
          {pageWindow(page, totalPages).map((target, i) =>
            target === null ? (
              <span key={`gap-${i}`} className={cn('text-z-muted px-1 text-[12px]', PHONE_HIDDEN)}>
                …
              </span>
            ) : (
              <span key={target} className={PHONE_HIDDEN}>
                {renderPage(target, count(target), {
                  variant: target === page ? 'soft' : 'default',
                  className: 'num min-w-8 px-2',
                  'aria-label': t('page', { page: target }),
                  'aria-current': target === page ? 'page' : undefined
                })}
              </span>
            )
          )}
          <span className='num text-z-muted px-1 text-[12px] min-[701px]:hidden'>
            {count(page)}/{count(totalPages)}
          </span>
          {renderPage(
            page + 1,
            <>
              {t('next')}
              <Icons.chevronRight size={14} />
            </>
          )}
        </nav>
      )}
    </div>
  );
}
