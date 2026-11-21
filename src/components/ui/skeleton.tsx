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
      className={cn(
        'bg-z-surface2/80 animate-pulse',
        SKELETON_VARIANTS[variant],
        className
      )}
      {...props}
    />
  );
}

export { Skeleton };
