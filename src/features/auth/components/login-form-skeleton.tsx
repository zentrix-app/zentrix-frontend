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
        <Skeleton className='mx-auto h-9 w-44' />
        <Skeleton className='mx-auto h-6 w-72' />
      </div>

      <div className='space-y-3'>
        <Skeleton className='h-12 w-full rounded-md' />
        <Skeleton className='mx-auto h-5 w-64' />
      </div>
    </div>
  );
}
