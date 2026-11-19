import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export interface RegisterFormSkeletonProps {
  className?: string;
}

export function RegisterFormSkeleton({ className }: RegisterFormSkeletonProps) {
  return (
    <div
      role='status'
      aria-label='Loading registration form'
      className={cn('grid gap-6 w-full max-w-sm', className)}
    >
      <div className='flex flex-col items-center space-y-2 text-center'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-4 w-60' />
      </div>

      <div className='space-y-4'>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-9 w-full' />
        </div>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-12' />
          <Skeleton className='h-9 w-full' />
        </div>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-9 w-full' />
        </div>
        <div className='space-y-2'>
          <div className='flex items-center justify-between'>
            <Skeleton className='h-4 w-28' />
          </div>
          <Skeleton className='h-9 w-full' />
        </div>
        <Skeleton className='h-9 w-full' />
      </div>

      <div className='flex justify-center'>
        <Skeleton className='h-4 w-44' />
      </div>
    </div>
  );
}
