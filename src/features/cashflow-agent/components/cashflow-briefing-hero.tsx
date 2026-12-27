'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZPill, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned, formatSignedPercent } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { PERIOD_DAYS } from '../constants';
import { CashflowDataSource } from '../enums';
import type { CashflowBriefing } from '../types';

interface CashflowBriefingHeroProps {
  briefing: CashflowBriefing;
}

function TrendPill({ percent }: { percent: number }) {
  const t = useTranslations('cashflowAgent.summary');
  const TrendIcon = percent > 0 ? Icons.trendingUp : Icons.trendingDown;
  return (
    <ZPill tone={percent > 0 ? 'up' : 'down'} className='num'>
      <TrendIcon size={12} />
      {t('trend', { percent: formatSignedPercent(percent) })}
    </ZPill>
  );
}

/** The viewer's own money of the period, what happened to it and where it is heading. */
export function CashflowBriefingHero({ briefing }: CashflowBriefingHeroProps) {
  const t = useTranslations('cashflowAgent.summary');
  const tRoot = useTranslations('cashflowAgent');
  const { totalCommission, commissionDays, projected30dUsd, momentumPct, currency } =
    briefing.summary;
  const projected = formatAmount(projected30dUsd);
  // The same figure twice says nothing about the next 30 days
  const showProjection = projected30dUsd > 0 && projected !== formatAmount(totalCommission);
  const headline = (
    briefing.customHeadline ?? tRoot(briefing.headlineKey, briefing.headlineParams)
  ).trim();

  return (
    <ZCard tint span={12} aria-label={t('title')}>
      <ZCardBody className='gap-2 pt-6 max-[700px]:pt-4'>
        <div className='flex flex-wrap items-center justify-between gap-x-3 gap-y-2'>
          <span className={zText.eyebrow}>
            {t('earned', { days: commissionDays ?? PERIOD_DAYS[briefing.period] })}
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
          {momentumPct !== null && momentumPct !== 0 && <TrendPill percent={momentumPct} />}
        </div>
        {headline && (
          <p className='text-z-text2 m-0 max-w-[70ch] text-[13.5px] leading-relaxed text-pretty'>
            {headline}
          </p>
        )}
        {showProjection && (
          <p className='num text-z-muted m-0 text-[12.5px]'>
            {t('projected', { amount: projected, currency })}
          </p>
        )}
      </ZCardBody>
    </ZCard>
  );
}
