import { Skeleton } from '@/components/ui/skeleton';

export default function ExchangeManagerLoading() {
  return (
    <div className='flex flex-1 flex-col p-4 md:px-6 space-y-6'>
      {/* Header Skeleton */}
      <div className='flex items-center justify-between'>
        <div className='flex flex-col gap-1.5'>
          <Skeleton className='h-8 w-44' />
          <Skeleton className='h-4 w-80' />
        </div>
        <Skeleton className='h-8 w-32 rounded-xl' />
      </div>

      {/* Main Workspace Skeleton */}
      <div className='flex-1 w-full min-h-[500px] h-[calc(100vh-180px)] rounded-3xl border border-border/40 bg-card/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-4'>
        {/* Left Tree Directory Skeleton */}
        <div className='md:col-span-5 flex flex-col gap-3 p-3 border-r border-border/20'>
          <div className='flex items-center justify-between pb-2'>
            <Skeleton className='h-6 w-36' />
            <Skeleton className='h-6 w-16 rounded-md' />
          </div>
          <Skeleton className='h-10 w-full rounded-xl' />
          <div className='space-y-2 mt-2'>
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
            <Skeleton className='h-12 w-full rounded-xl' />
          </div>
        </div>

        {/* Right Details/Table Skeleton */}
        <div className='md:col-span-7 flex flex-col gap-4 p-3'>
          <div className='flex items-center justify-between'>
            <Skeleton className='h-8 w-48' />
            <Skeleton className='h-8 w-24 rounded-lg' />
          </div>
          <div className='grid grid-cols-2 gap-4'>
            <Skeleton className='h-24 w-full rounded-2xl' />
            <Skeleton className='h-24 w-full rounded-2xl' />
          </div>
          <Skeleton className='h-48 w-full rounded-2xl mt-2' />
        </div>
      </div>
    </div>
  );
}
