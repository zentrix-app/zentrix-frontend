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
      className={cn('grid gap-6 w-full max-w-sm', className)}
    >
      <div className='flex flex-col items-center space-y-2 text-center'>
        <Skeleton className='h-8 w-40' />
        <Skeleton className='h-4 w-64' />
      </div>

      <div className='space-y-4'>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-12' />
          <Skeleton className='h-9 w-full' />
        </div>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-9 w-full' />
        </div>
        <Skeleton className='h-9 w-full' />
      </div>

      <Skeleton className='h-9 w-full' />

      <div className='flex justify-center pt-2 border-t border-border'>
        <Skeleton className='h-4 w-48' />
      </div>
    </div>
  );
}
