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
      data-slot='skeleton'
      className={cn('grid gap-6 w-full max-w-sm', className)}
    >
      <div className='flex flex-col items-center space-y-2 text-center'>
        <Skeleton className='h-8 w-48' />
        <Skeleton className='h-4 w-60' />
      </div>

      <div className='space-y-3 rounded-lg border border-border p-4'>
        <Skeleton className='h-10 w-full' />
        <Skeleton className='h-10 w-full' />
        <Skeleton className='h-10 w-full' />
      </div>

      <Skeleton className='h-11 w-full rounded-md' />

      <div className='flex justify-center pt-2 border-t border-border'>
        <Skeleton className='h-4 w-44' />
      </div>
    </div>
  );
}
