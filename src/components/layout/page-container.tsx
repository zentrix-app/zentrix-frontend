import React from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { MotionMain } from '@/components/zentrix/motion';
import { SKELETON_BUTTON, SkeletonLine } from '@/components/zentrix/skeleton-parts';
import { Skeleton } from '@/components/ui/skeleton';
import { MAIN_CONTENT_ID } from '@/config/constants';

// Shared with the skeleton, so the loading page starts where the real one does
const PAGE_LAYOUT_CLASS =
  'flex w-full max-w-[1360px] flex-col gap-5 px-8 pt-7 pb-14 max-[700px]:gap-3 max-[700px]:px-4 max-[700px]:pt-4 max-[700px]:pb-8';
const PAGE_HEADER_CLASS = 'flex flex-wrap justify-between gap-4 max-[700px]:gap-3';

function PageSkeleton() {
  return (
    <div className='flex flex-1 flex-col gap-5'>
      <div className='space-y-2'>
        <Skeleton className='h-4 w-40' />
        <Skeleton className='h-8 w-72' />
      </div>
      <Skeleton className='h-52 w-full rounded-[20px]' />
      <Skeleton className='h-52 w-full rounded-[20px]' />
    </div>
  );
}

export interface PageShellSkeletonProps {
  children?: React.ReactNode;
  hasEyebrow?: boolean;
  hasBreadcrumb?: boolean;
  // Size classes of the description; a long one pushes the buttons to a second row
  description?: string;
  // One width class per header button
  actions?: readonly string[];
  className?: string;
}

export function PageShellSkeleton({
  children,
  hasEyebrow = true,
  hasBreadcrumb = false,
  description,
  actions = [],
  className
}: PageShellSkeletonProps) {
  return (
    <div data-slot='page-shell-skeleton' className={cn(PAGE_LAYOUT_CLASS, className)}>
      <div className={cn(PAGE_HEADER_CLASS, 'items-end')}>
        <div className='min-w-0 max-w-full'>
          {(hasBreadcrumb || hasEyebrow) && (
            <SkeletonLine
              className={hasBreadcrumb ? 'mb-2 w-48' : 'mb-1 w-36 max-[700px]:mb-0.5'}
            />
          )}
          <SkeletonLine className='h-[33px] w-52 max-[700px]:h-[26px] max-[700px]:w-40' />
          {description && <SkeletonLine className={cn('mt-1.5 h-[18px]', description)} />}
        </div>
        {actions.length > 0 && (
          <div className='flex flex-wrap gap-2.5'>
            {actions.map((width) => (
              <Skeleton key={width} className={cn(SKELETON_BUTTON, width)} />
            ))}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

export interface PageContainerProps {
  children: React.ReactNode;
  isLoading?: boolean;
  customSkeleton?: React.ReactNode;
  access?: boolean;
  accessFallback?: React.ReactNode;
  pageTitle?: React.ReactNode;
  // Small muted line above the title
  pageEyebrow?: React.ReactNode;
  // Rendered above the title instead of the eyebrow
  pageBreadcrumb?: React.ReactNode;
  pageDescription?: React.ReactNode;
  pageHeaderAction?: React.ReactNode;
  className?: string;
}

export default function PageContainer({
  children,
  isLoading = false,
  customSkeleton,
  access = true,
  accessFallback,
  pageTitle,
  pageEyebrow,
  pageBreadcrumb,
  pageDescription,
  pageHeaderAction,
  className
}: PageContainerProps) {
  const t = useTranslations('common');

  if (!access) {
    return (
      <main
        id={MAIN_CONTENT_ID}
        tabIndex={-1}
        className='flex flex-1 items-center justify-center p-4 outline-none md:px-6'
      >
        {accessFallback ?? <div className='text-z-muted text-center text-lg'>{t('noAccess')}</div>}
      </main>
    );
  }

  const hasHeader =
    pageTitle || pageEyebrow || pageBreadcrumb || pageDescription || pageHeaderAction;

  return (
    <MotionMain
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className={cn('outline-none', PAGE_LAYOUT_CLASS, className)}
    >
      {hasHeader && (
        <div className={cn(PAGE_HEADER_CLASS, pageTitle ? 'items-end' : 'items-center')}>
          <div className='min-w-0'>
            {pageBreadcrumb}
            {!pageBreadcrumb && pageEyebrow && (
              <div className='text-z-muted text-[13px] font-medium'>{pageEyebrow}</div>
            )}
            {pageTitle && (
              <h1
                className={cn(
                  'm-0 text-[28px] leading-[1.2] font-bold tracking-[-0.02em] max-[700px]:text-[22px]',
                  !pageBreadcrumb && pageEyebrow && 'mt-1 max-[700px]:mt-0.5'
                )}
              >
                {pageTitle}
              </h1>
            )}
            {pageDescription && (
              <div className='text-z-muted mt-1.5 text-[12px]'>{pageDescription}</div>
            )}
          </div>
          {pageHeaderAction && <div className='flex flex-wrap gap-2.5'>{pageHeaderAction}</div>}
        </div>
      )}
      {isLoading ? (customSkeleton ?? <PageSkeleton />) : children}
    </MotionMain>
  );
}
