import { PageShellSkeleton } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';

export function CashflowAgentSkeleton() {
  return (
    <PageShellSkeleton hasEyebrow hasDescription hasActions>
      <div className='grid grid-cols-12 gap-5'>
        <Skeleton className='col-span-12 h-56 rounded-[20px]' />
        <Skeleton className='col-span-12 h-52 rounded-[20px]' />
        <Skeleton className='col-span-12 h-80 rounded-[20px] min-[1181px]:col-span-7' />
        <Skeleton className='col-span-12 h-80 rounded-[20px] min-[1181px]:col-span-5' />
        <Skeleton className='col-span-12 h-64 rounded-[20px] min-[1181px]:col-span-6' />
        <Skeleton className='col-span-12 h-64 rounded-[20px] min-[1181px]:col-span-6' />
      </div>
    </PageShellSkeleton>
  );
}
