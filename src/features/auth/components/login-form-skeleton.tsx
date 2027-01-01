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
      className={cn('space-y-3', className)}
    >
      <Skeleton className='h-12 w-full rounded-md' />
      <Skeleton className='mx-auto h-5 w-64' />
    </div>
  );
}
