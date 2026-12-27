import type * as React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { ZCard, zStatStrip } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

/** Same height as a md button, touch devices included. */
export const SKELETON_BUTTON = 'h-10 rounded-xl pointer-coarse:h-11';
/** Same height as a segmented control. */
export const SKELETON_SEGMENTED = 'h-[42px] rounded-xl pointer-coarse:h-[46px]';

/** A bar inside a box as tall as the text line it stands for; size it with `className`. */
export function SkeletonLine({ className }: { className?: string }) {
  return (
    <div className={cn('flex h-5 w-24 max-w-full items-center', className)}>
      <Skeleton className='h-[60%] w-full' />
    </div>
  );
}

interface StatStripSkeletonProps {
  cells: number;
  gridClassName: string;
  cellClassName?: string;
  header?: React.ReactNode;
  footer?: React.ReactNode;
}

/** Stands in for a card built with `zStatStrip`. */
export function StatStripSkeleton({
  cells,
  gridClassName,
  cellClassName,
  header,
  footer
}: StatStripSkeletonProps) {
  return (
    <ZCard>
      {header}
      <div className={cn(zStatStrip.grid, gridClassName)}>
        {Array.from({ length: cells }, (_, cell) => (
          <div key={cell} className={cn(zStatStrip.cell, cellClassName)}>
            <SkeletonLine className='w-20' />
            <SkeletonLine className='mt-0.5 h-[31px] w-24 max-[700px]:h-[24px] max-[700px]:w-16' />
          </div>
        ))}
      </div>
      {footer}
    </ZCard>
  );
}
