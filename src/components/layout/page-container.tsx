import React from 'react';
import { cn } from '@/lib/utils';
import { MotionMain } from '@/components/zentrix/motion';

function PageSkeleton() {
  return (
    <div className='flex flex-1 animate-pulse flex-col gap-5'>
      <div>
        <div className='bg-z-surface2 mb-2 h-4 w-40 rounded' />
        <div className='bg-z-surface2 h-8 w-72 rounded' />
      </div>
      <div className='bg-z-surface2 h-40 w-full rounded-[20px]' />
      <div className='bg-z-surface2 h-40 w-full rounded-[20px]' />
    </div>
  );
}

export interface PageContainerProps {
  children: React.ReactNode;
  isLoading?: boolean;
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
  access = true,
  accessFallback,
  pageTitle,
  pageEyebrow,
  pageBreadcrumb,
  pageDescription,
  pageHeaderAction,
  className
}: PageContainerProps) {
  if (!access) {
    return (
      <div className='flex flex-1 items-center justify-center p-4 md:px-6'>
        {accessFallback ?? (
          <div className='text-z-muted text-center text-lg'>
            You do not have access to this page.
          </div>
        )}
      </div>
    );
  }

  const hasHeader = pageTitle || pageHeaderAction;

  return (
    <MotionMain
      className={cn(
        'flex w-full max-w-[1360px] flex-col gap-5 px-8 pt-7 pb-14 max-[700px]:px-4 max-[700px]:pt-5 max-[700px]:pb-10',
        className
      )}
    >
      {hasHeader && (
        <div className='flex flex-wrap items-end justify-between gap-4'>
          <div className='min-w-0'>
            {pageBreadcrumb}
            {!pageBreadcrumb && pageEyebrow && (
              <div className='text-z-muted text-[13px] font-medium'>{pageEyebrow}</div>
            )}
            {pageTitle && (
              <h1
                className={cn(
                  'm-0 text-[28px] leading-[1.2] font-bold tracking-[-0.02em]',
                  !pageBreadcrumb && pageEyebrow && 'mt-1'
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
      {isLoading ? <PageSkeleton /> : children}
    </MotionMain>
  );
}
