import React from 'react';
import { cn } from '@/lib/utils';

const SKELETON_VARIANTS = {
  line: 'rounded-md',
  card: 'rounded-[20px] border border-z-line-soft bg-z-surface',
  circle: 'rounded-full'
} as const;

export type SkeletonVariant = keyof typeof SKELETON_VARIANTS;

export interface SkeletonProps extends React.ComponentProps<'div'> {
  variant?: SkeletonVariant;
}

function Skeleton({ className, variant = 'line', ...props }: SkeletonProps) {
  return (
    <div
      data-slot='skeleton'
      // Mixed from the text color, so it shows on the page, on cards and on tinted cards
      className={cn('bg-z-fg/10 animate-pulse', SKELETON_VARIANTS[variant], className)}
      {...props}
    />
  );
}

export { Skeleton };
