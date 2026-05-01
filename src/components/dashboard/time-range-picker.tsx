'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useMemo, useCallback } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatMonth } from '@/lib/utils';

interface TimeRangePickerProps {
  fromMonth: number;
  toMonth: number;
}

// Generate last 12 months options
function getMonthOptions() {
  const options: { value: number; label: string }[] = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const month = parseInt(`${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`, 10);
    options.push({ value: month, label: formatMonth(month) });
  }
  return options;
}

export function TimeRangePicker({ fromMonth, toMonth }: TimeRangePickerProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const options = useMemo(() => getMonthOptions(), []);

  const handleFromChange = useCallback(
    (value: string | null) => {
      if (!value) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set('from', value);
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, searchParams, pathname]
  );

  const handleToChange = useCallback(
    (value: string | null) => {
      if (!value) return;
      const params = new URLSearchParams(searchParams.toString());
      params.set('to', value);
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, searchParams, pathname]
  );

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">From</span>
      <Select value={String(fromMonth)} onValueChange={handleFromChange}>
        <SelectTrigger className="w-[120px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={String(opt.value)}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span className="text-sm text-muted-foreground">to</span>
      <Select value={String(toMonth)} onValueChange={handleToChange}>
        <SelectTrigger className="w-[120px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={String(opt.value)}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}