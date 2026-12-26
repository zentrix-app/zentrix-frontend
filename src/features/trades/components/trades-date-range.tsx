'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { zFieldClass } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { customDatesFor, dayKeyOf } from '../date-range';
import { TradeDateRange, type TradesLedgerFilters } from '../types';

// A year typed digit by digit is a valid date long before it is finished
const EARLIEST_DAY = '2000-01-01';

type DateField = 'from' | 'to';

interface TradesDateRangeProps {
  filters: TradesLedgerFilters;
  onChange: (patch: Partial<TradesLedgerFilters>) => void;
}

export function TradesDateRangeSelect({ filters, onChange }: TradesDateRangeProps) {
  const t = useTranslations('trade.list');

  function handleRange(range: TradeDateRange): void {
    const dates =
      range === TradeDateRange.CUSTOM ? customDatesFor(filters, new Date()) : { from: '', to: '' };
    onChange({ range, ...dates });
  }

  return (
    <Select value={filters.range} onValueChange={(value) => handleRange(value as TradeDateRange)}>
      <SelectTrigger
        aria-label={t('rangeAria')}
        className='h-8 w-[150px] shrink-0 text-[13px] pointer-coarse:h-11'
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.values(TradeDateRange).map((range) => (
          <SelectItem key={range} value={range}>
            {t(`ranges.${range}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function DateInput({
  label,
  value,
  onCommit
}: {
  label: string;
  value: string;
  onCommit: (day: string) => void;
}) {
  const [draft, setDraft] = React.useState(value);

  return (
    <label className='flex min-w-0 items-center gap-2 text-[12px] max-[700px]:flex-col max-[700px]:items-stretch max-[700px]:gap-1'>
      <span className='text-z-muted shrink-0'>{label}</span>
      <input
        type='date'
        value={draft}
        min={EARLIEST_DAY}
        max={dayKeyOf(new Date())}
        onChange={(e) => {
          const day = e.target.value;
          setDraft(day);
          if (day === '' || day >= EARLIEST_DAY) onCommit(day);
        }}
        className={cn(
          zFieldClass,
          'h-10 w-[150px] min-w-0 text-[13px] max-[700px]:w-full pointer-coarse:h-11'
        )}
      />
    </label>
  );
}

/** Shown under the header only while a custom range is picked. */
export function TradesCustomDates({ filters, onChange }: TradesDateRangeProps) {
  const t = useTranslations('trade.list');
  if (filters.range !== TradeDateRange.CUSTOM) return null;

  const fields: DateField[] = ['from', 'to'];
  return (
    <div className='flex w-full flex-wrap justify-end gap-3 max-[700px]:grid max-[700px]:grid-cols-2'>
      {fields.map((field) => (
        <DateInput
          key={field}
          label={t(`dates.${field}`)}
          value={filters[field]}
          onCommit={(day) => onChange({ [field]: day })}
        />
      ))}
    </div>
  );
}
