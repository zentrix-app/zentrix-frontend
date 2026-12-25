'use client';

import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  ZBar,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZIconTile,
  ZPill,
  zText,
  type ZTone
} from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { PersonaTierEnum } from '@/lib/view-persona';
import { CashflowHealthStatus } from '../enums';
import type { CashflowBriefing } from '../types';

const HEALTH_TONE_MAP: Record<CashflowHealthStatus, ZTone> = {
  [CashflowHealthStatus.HEALTHY]: 'up',
  [CashflowHealthStatus.WATCH]: 'warn',
  [CashflowHealthStatus.CRITICAL]: 'down'
};

function formatSignedCurrency(value: number, currency: string): string {
  const absFormatted = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return value < 0 ? `-${absFormatted} ${currency}` : `${absFormatted} ${currency}`;
}

interface CashflowBriefingHeroProps {
  briefing: CashflowBriefing;
}

export function CashflowBriefingHero({ briefing }: CashflowBriefingHeroProps) {
  const t = useTranslations('cashflowAgent');
  const { summary } = briefing;
  const isPersonal = briefing.tier === PersonaTierEnum.F2;
  const isNetPositive = summary.netCashflow >= 0;

  const headlineText = briefing.customHeadline
    ? briefing.customHeadline
    : t(briefing.headlineKey, briefing.headlineParams);

  const velocityCells = [
    {
      key: 'projected',
      label: t('summary.projected30d'),
      value: formatSignedCurrency(summary.projected30dUsd, summary.currency),
      hint: t('summary.dailyRunRateHint', {
        amount: formatSignedCurrency(summary.dailyRunRateUsd, summary.currency)
      }),
      valueClass: 'text-z-primary-text'
    },
    {
      key: 'commission',
      label: isPersonal ? t('summary.personalRebate') : t('summary.downlineCommission'),
      value: formatSignedCurrency(summary.totalCommission, summary.currency),
      hint:
        summary.commissionDays === undefined
          ? t('summary.volumeLotsHint', { lots: summary.totalVolumeLots.toFixed(2) })
          : t('summary.commissionDaysHint', { days: summary.commissionDays }),
      valueClass: 'text-z-fg'
    },
    {
      key: 'clawback',
      label: t('summary.clawbackLoss'),
      value:
        summary.clawbackLoss > 0
          ? `-${formatSignedCurrency(summary.clawbackLoss, summary.currency)}`
          : formatSignedCurrency(0, summary.currency),
      hint: t('summary.clawbackRateHint', { rate: summary.clawbackRatePercent }),
      valueClass: summary.clawbackLoss > 0 ? 'text-z-down' : 'text-z-up'
    },
    {
      key: 'liquidity',
      label: t('summary.availableBalance'),
      value: formatSignedCurrency(summary.availableBalance, summary.currency),
      hint:
        summary.pendingPayout > 0
          ? t('summary.pendingHint', {
              amount: formatSignedCurrency(summary.pendingPayout, summary.currency)
            })
          : t('summary.withdrawnHint', {
              amount: formatSignedCurrency(summary.withdrawnTotal, summary.currency)
            }),
      valueClass: summary.availableBalance >= 0 ? 'text-z-up' : 'text-z-down'
    },
    {
      key: 'held',
      label: t('summary.heldBalance'),
      value: formatSignedCurrency(summary.heldBalance, summary.currency),
      hint: t('summary.heldHint'),
      valueClass: summary.heldBalance > 0 ? 'text-z-warn-text' : 'text-z-fg'
    }
  ];

  return (
    <ZCard tint span={12} aria-label={t('briefing.title')}>
      <ZCardHeader
        title={
          <span className='inline-flex items-center gap-2.5'>
            <ZIconTile tone='pri' size='sm'>
              <Icons.zAiAgent size={16} />
            </ZIconTile>
            <span>{t('briefing.title')}</span>
          </span>
        }
        action={
          <div className='flex flex-wrap items-center gap-2.5'>
            {summary.momentumPct !== null && (
              <ZPill tone={summary.momentumPct >= 0 ? 'up' : 'down'}>
                {summary.momentumPct >= 0 ? (
                  <Icons.trendingUp size={12} />
                ) : (
                  <Icons.trendingDown size={12} />
                )}
                {t('briefing.momentumTag', {
                  pct: `${summary.momentumPct >= 0 ? '+' : ''}${summary.momentumPct}`
                })}
              </ZPill>
            )}
            <div className='hidden items-center gap-2 sm:flex'>
              <span className='text-z-muted text-[11.5px] font-medium'>
                {t('briefing.healthLabel')}
              </span>
              <ZBar value={briefing.healthScore} className='w-16' />
            </div>
            <ZPill tone={HEALTH_TONE_MAP[briefing.healthStatus]} dot>
              {t(`health.${briefing.healthStatus}`, { score: briefing.healthScore })}
            </ZPill>
          </div>
        }
      />
      <ZCardBody className='gap-5'>
        <div className='flex flex-col justify-between gap-4 lg:flex-row lg:items-end'>
          <div className='flex flex-col gap-2'>
            <span className={zText.eyebrow}>{t('summary.netCashflow')}</span>
            <div className='flex flex-wrap items-center gap-3'>
              <span
                className={cn(
                  'num text-[40px] leading-[1.06] font-bold tracking-[-0.03em] max-[520px]:text-[30px]',
                  isNetPositive ? 'text-z-up' : 'text-z-down'
                )}
              >
                {formatSignedCurrency(summary.netCashflow, summary.currency)}
              </span>
              <ZPill tone={isNetPositive ? 'up' : 'down'}>
                {isNetPositive ? <Icons.trendingUp size={13} /> : <Icons.trendingDown size={13} />}
                {isNetPositive ? t('briefing.netPositiveTag') : t('briefing.netNegativeTag')}
              </ZPill>
            </div>
            <p className='text-z-text2 m-0 max-w-[70ch] text-[13.5px] leading-relaxed text-pretty'>
              {headlineText}
            </p>
          </div>
        </div>

        <div className='border-z-line-soft grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5'>
          {velocityCells.map((cell) => (
            <div key={cell.key} className='flex min-w-0 flex-col gap-1'>
              <span className={zText.eyebrow}>{cell.label}</span>
              <span className={cn('num text-[18px] font-bold tracking-tight', cell.valueClass)}>
                {cell.value}
              </span>
              <span className='text-z-muted truncate text-[11.5px]'>{cell.hint}</span>
            </div>
          ))}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
