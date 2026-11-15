import React from 'react';
import { Card } from '@/components/ui/card';

export interface OverviewMetricCardProps {
  title: string;
  value: React.ReactNode;
  icon: React.ReactNode;
  footer: React.ReactNode;
}

export function OverviewMetricCard({ title, value, icon, footer }: OverviewMetricCardProps) {
  return (
    <Card className='bg-card/30 border border-border/40 p-5 rounded-2xl shadow-sm hover:border-border/80 transition-all duration-200 select-none flex flex-col justify-between min-h-[140px]'>
      <div className='flex justify-between items-start w-full'>
        <div>
          <p className='text-[10px] md:text-[11px] font-extrabold tracking-wider text-muted-foreground uppercase'>
            {title}
          </p>
          <div className='text-2xl font-bold font-mono text-foreground mt-2'>{value}</div>
        </div>
        <div className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'>
          {icon}
        </div>
      </div>
      <div className='mt-4 flex items-center gap-1 text-[11px] font-bold'>{footer}</div>
    </Card>
  );
}
