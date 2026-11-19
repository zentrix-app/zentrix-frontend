'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { ZSegmented } from '@/components/zentrix/primitives';
import type { HomePeriod } from '../api/types';

const PERIODS: HomePeriod[] = ['week', 'month', 'year'];

export function PeriodSwitch() {
  const t = useTranslations('home.period');
  const [period, setPeriod] = React.useState<HomePeriod>('month');

  return (
    <ZSegmented
      ariaLabel={t('aria')}
      value={period}
      onValueChange={setPeriod}
      options={PERIODS.map((value) => ({ value, label: t(value) }))}
    />
  );
}
