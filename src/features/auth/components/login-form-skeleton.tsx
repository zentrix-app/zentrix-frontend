import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface LoginFormSkeletonProps {
  className?: string;
}

export function LoginFormSkeleton({ className }: LoginFormSkeletonProps) {
  return (
    <div
      role='status'
      aria-label='Loading login form'
      data-slot='skeleton'
      className={cn('flex flex-col gap-8', className)}
    >
      <div className='space-y-2'>
        <Skeleton className='h-8 w-full max-w-80 lg:h-12 lg:max-w-md' />
        <Skeleton className='h-8 w-full max-w-72 lg:h-12 lg:max-w-sm' />
      </div>
      <div className='space-y-3 sm:max-w-sm'>
        <Skeleton className='h-12 w-full rounded-md' />
        <Skeleton className='h-5 w-64' />
      </div>
    </div>
  );
}
