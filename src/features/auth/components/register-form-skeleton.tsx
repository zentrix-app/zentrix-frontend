import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { AUTH_FORM_CLASS } from '../constants';

export interface RegisterFormSkeletonProps {
  className?: string;
}

export function RegisterFormSkeleton({ className }: RegisterFormSkeletonProps) {
  return (
    <div
      role='status'
      aria-label='Loading registration form'
      data-slot='skeleton'
      className={cn(AUTH_FORM_CLASS, className)}
    >
      <div className='space-y-2.5'>
        <Skeleton className='h-9 w-64' />
        <Skeleton className='h-12 w-full' />
      </div>

      <div className='space-y-5 max-sm:my-auto'>
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-12 w-full' />
      </div>

      <div className='space-y-3'>
        <Skeleton className='h-12 w-full rounded-md' />
        <Skeleton className='mx-auto h-5 w-72' />
      </div>

      <div className='border-border flex justify-center border-t pt-5'>
        <Skeleton className='h-5 w-52' />
      </div>
    </div>
  );
}
