import { Card } from '@/components/ui/card';

export function LeftMetricsSkeleton() {
  return (
    <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl p-6 relative overflow-hidden animate-pulse'>
      <div className='space-y-2 relative z-10'>
        <div className='h-3 w-32 bg-muted/40 rounded animate-pulse' />
        <div className='h-6 w-56 bg-muted/30 rounded animate-pulse' />
        <div className='h-4 w-40 bg-muted/20 rounded animate-pulse' />
      </div>
      <div className='border-t border-border/10 my-5 relative z-10' />
      <div className='grid grid-cols-2 gap-4 relative z-10'>
        {[0, 1].map((column) => (
          <div key={column} className='space-y-2'>
            <div className='h-3 w-28 bg-muted/30 rounded animate-pulse' />
            <div className='h-6 w-32 bg-muted/20 rounded animate-pulse' />
          </div>
        ))}
      </div>
      <div className='h-12 w-full bg-muted/25 rounded-xl mt-6 animate-pulse' />
    </Card>
  );
}
