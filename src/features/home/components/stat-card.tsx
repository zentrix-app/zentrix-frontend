import * as React from 'react';
import { AutoCount } from '@/components/zentrix/motion';

import { ZCard, ZCardBody, ZIconTile, ZPill, zText } from '@/components/zentrix/primitives';
import { ZSparkline } from '@/components/zentrix/sparkline';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  icon: React.ReactNode;
  value: string;
  unit: string;
  // Optional for roles without a month-over-month comparison
  change?: string;
  comparison?: string;
  series?: number[];
}

export function StatCard({ label, icon, value, unit, change, comparison, series }: StatCardProps) {
  return (
    <ZCard span={4} aria-label={label} className='min-h-[164px]'>
      <ZCardBody className='h-full justify-between gap-3 px-6 py-5'>
        <div className='flex items-center justify-between'>
          <span className={zText.eyebrow}>{label}</span>
          <ZIconTile tone='neu' size='sm'>
            {icon}
          </ZIconTile>
        </div>
        <div className='flex items-end justify-between gap-3'>
          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-baseline gap-1.5'>
              <span className='num text-[23px] font-bold tracking-[-0.02em] leading-tight min-[1300px]:text-[25px]'>
                <AutoCount text={value} />
              </span>{' '}
              <span className={cn(zText.unit, 'text-[13px] whitespace-nowrap')}>{unit}</span>
            </div>
            {(change || comparison) && (
              <div className='mt-1.5 flex min-h-[22px] flex-wrap items-center gap-1.5 text-[12px]'>
                {change && (
                  <ZPill tone='up' className='h-[22px]'>
                    ▲ {change}
                  </ZPill>
                )}
                {comparison && <span className='text-z-muted whitespace-nowrap'>{comparison}</span>}
              </div>
            )}
          </div>
          {series && series.length > 0 && (
            <div className='shrink-0'>
              <ZSparkline values={series} width={84} />
            </div>
          )}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
