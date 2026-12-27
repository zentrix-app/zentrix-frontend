import type * as React from 'react';
import { useTranslations } from 'next-intl';
import { ZCard, ZCardBody, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { PERIOD_DAYS } from '../constants';
import { CashflowDataSource } from '../enums';
import type { CashflowBriefing } from '../types';

interface EarnedCardProps {
  briefing: CashflowBriefing;
  // Beside the amount
  aside?: React.ReactNode;
  children: React.ReactNode;
}

/** The viewer's own money of the period, and below it what to know about it. */
export function EarnedCard({ briefing, aside, children }: EarnedCardProps) {
  const t = useTranslations('cashflowAgent.summary');
  const { totalCommission, commissionDays, currency } = briefing.summary;

  return (
    <ZCard tint span={12} aria-label={t('title')}>
      <ZCardBody className='gap-2 pt-6 max-[700px]:pt-4'>
        <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2'>
          <span className={zText.eyebrow}>
            {t('earned', { days: commissionDays || PERIOD_DAYS[briefing.period] })}
          </span>
          {briefing.source !== CashflowDataSource.AI_BACKEND && (
            <ZPill tone='info'>{t('sourceLive')}</ZPill>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1.5'>
          <span className='flex items-baseline gap-2'>
            <span
              className={cn(
                zText.big,
                'max-[700px]:text-[34px]',
                totalCommission > 0 && 'text-z-primary-text',
                totalCommission < 0 && 'text-z-down-text'
              )}
            >
              {totalCommission < 0 ? formatSigned(totalCommission) : formatAmount(totalCommission)}
            </span>
            <span className={zText.unit}>{currency}</span>
          </span>
          {aside}
        </div>
        {children}
      </ZCardBody>
    </ZCard>
  );
}
