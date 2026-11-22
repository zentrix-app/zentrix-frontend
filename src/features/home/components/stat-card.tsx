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
    <ZCard span={4} aria-label={label} className='min-h-[148px]'>
      <ZCardBody className='gap-3 px-6 py-5'>
        <div className='flex items-center justify-between'>
          <span className={zText.eyebrow}>{label}</span>
          <ZIconTile tone='neu' size='sm'>
            {icon}
          </ZIconTile>
        </div>
        <div className='flex items-end justify-between gap-3'>
          <div className='min-w-0'>
            <div className={zText.mid}>
              <AutoCount text={value} />{' '}
              <span className={cn(zText.unit, 'text-[13px]')}>{unit}</span>
            </div>
            {(change || comparison) && (
              <div className={cn('mt-1 text-[12px]', !change && 'flex min-h-[22px] items-center')}>
                {change && (
                  <>
                    <ZPill tone='up' className='h-[22px]'>
                      ▲ {change}
                    </ZPill>{' '}
                  </>
                )}
                <span className='text-z-muted'>{comparison}</span>
              </div>
            )}
          </div>
          {series && <ZSparkline values={series} />}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
