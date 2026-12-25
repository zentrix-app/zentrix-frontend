'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import type { PaginationMeta } from '@/lib/services/service-types';
import { cn } from '@/lib/utils';

interface ZPaginationProps {
  pagination?: PaginationMeta | null;
  onPageChange?: (page: number) => void;
  getHref?: (page: number) => string;
  className?: string;
}

export function ZPagination({ pagination, onPageChange, getHref, className }: ZPaginationProps) {
  const t = useTranslations('pagination');

  if (!pagination || pagination.total_items <= 0 || pagination.total_pages < 1) return null;

  const { page, total_pages: totalPages, total_items: totalItems } = pagination;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div
      className={cn(
        'border-z-border flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3',
        className
      )}
    >
      <span className='num text-z-muted text-[12px]'>
        {t('summary', { page, totalPages, totalItems })}
      </span>

      <div className='flex items-center gap-2'>
        {hasPrev && getHref ? (
          <ZButton asChild size='sm'>
            <Link href={getHref(page - 1)}>
              <Icons.chevronLeft size={14} />
              {t('previous')}
            </Link>
          </ZButton>
        ) : (
          <ZButton
            type='button'
            size='sm'
            disabled={!hasPrev}
            onClick={() => onPageChange?.(page - 1)}
          >
            <Icons.chevronLeft size={14} />
            {t('previous')}
          </ZButton>
        )}

        {hasNext && getHref ? (
          <ZButton asChild size='sm'>
            <Link href={getHref(page + 1)}>
              {t('next')}
              <Icons.chevronRight size={14} />
            </Link>
          </ZButton>
        ) : (
          <ZButton
            type='button'
            size='sm'
            disabled={!hasNext}
            onClick={() => onPageChange?.(page + 1)}
          >
            {t('next')}
            <Icons.chevronRight size={14} />
          </ZButton>
        )}
      </div>
    </div>
  );
}
