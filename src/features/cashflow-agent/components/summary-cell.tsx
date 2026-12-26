import type * as React from 'react';
import { zText } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';

interface SummaryCellProps {
  label: string;
  value: string;
  // Wraps under the value when a narrow phone has no room for both
  unit?: string;
  hint: React.ReactNode;
  valueClassName?: string;
}

export function SummaryCell({ label, value, unit, hint, valueClassName }: SummaryCellProps) {
  return (
    <div className='flex min-w-0 flex-col gap-1'>
      <span className={zText.eyebrow}>{label}</span>
      <span
        className={cn(
          'num text-[18px] font-bold tracking-tight max-[700px]:text-[16px]',
          valueClassName
        )}
      >
        {value} {unit}
      </span>
      <span className='text-z-muted text-[11.5px] text-pretty'>{hint}</span>
    </div>
  );
}
