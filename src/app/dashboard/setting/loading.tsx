import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export default function SettingLoading() {
  return (
    <div className='flex flex-1 flex-col p-4 md:px-6 space-y-6'>
      <div className='flex flex-col gap-1.5'>
        <Skeleton className='h-8 w-40' />
        <Skeleton className='h-4 w-72' />
      </div>

      <div className='grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch'>
        {/* Left Column Skeleton */}
        <div className='lg:col-span-5'>
          <Card className='p-6 space-y-6'>
            <CardHeader className='p-0 flex flex-row items-center gap-3'>
              <Skeleton className='size-11 rounded-xl' />
              <div className='space-y-1.5 flex-1'>
                <Skeleton className='h-5 w-32' />
                <Skeleton className='h-3.5 w-48' />
              </div>
            </CardHeader>
            <CardContent className='p-0 space-y-6'>
              <Skeleton className='h-24 w-full rounded-xl' />
              <Skeleton className='h-36 w-full rounded-xl' />
              <Skeleton className='h-28 w-full rounded-xl' />
            </CardContent>
          </Card>
        </div>

        {/* Right Column Skeleton */}
        <div className='lg:col-span-7'>
          <Card className='p-6 space-y-6'>
            <CardHeader className='p-0 flex flex-row items-center justify-between'>
              <div className='space-y-1.5'>
                <Skeleton className='h-5 w-40' />
                <Skeleton className='h-3.5 w-56' />
              </div>
              <Skeleton className='h-8 w-24 rounded-lg' />
            </CardHeader>
            <CardContent className='p-0 space-y-3'>
              <Skeleton className='h-12 w-full rounded-lg' />
              <Skeleton className='h-12 w-full rounded-lg' />
              <Skeleton className='h-12 w-full rounded-lg' />
              <Skeleton className='h-12 w-full rounded-lg' />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
