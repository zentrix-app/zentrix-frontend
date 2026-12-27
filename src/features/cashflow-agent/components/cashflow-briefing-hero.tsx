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
import { MISSING_VALUE } from '@/features/network/constants';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { PERIOD_DAYS } from '../constants';
import { CashflowHealthStatus } from '../enums';
import { downlineUnit, heldParams } from '../playbook-context';
import type { CashflowBriefing } from '../types';
import { SummaryCell } from './summary-cell';

const HEALTH_TONE_MAP: Record<CashflowHealthStatus, ZTone> = {
  [CashflowHealthStatus.HEALTHY]: 'up',
  [CashflowHealthStatus.WATCH]: 'warn',
  [CashflowHealthStatus.CRITICAL]: 'down'
};

function momentumTone(momentumPct: number | null): string {
  if (!momentumPct) return 'text-z-fg';
  return momentumPct > 0 ? 'text-z-up' : 'text-z-down';
}

interface CashflowBriefingHeroProps {
  briefing: CashflowBriefing;
}

export function CashflowBriefingHero({ briefing }: CashflowBriefingHeroProps) {
  const t = useTranslations('cashflowAgent');
  const { summary } = briefing;
  const { currency, momentumPct } = summary;
  const isNetPositive = summary.netCashflow >= 0;

  const cells = [
    {
      key: 'commission',
      label: t('summary.downlineCommission'),
      value: formatAmount(summary.totalCommission),
      unit: currency,
      hint:
        summary.commissionDays === undefined
          ? t('summary.volumeLotsHint', { lots: summary.totalVolumeLots.toFixed(2) })
          : t('summary.commissionDaysHint', { days: summary.commissionDays }),
      valueClassName: 'text-z-fg'
    },
    {
      key: 'momentum',
      label: t('summary.momentum'),
      value: momentumPct === null ? MISSING_VALUE : `${momentumPct > 0 ? '+' : ''}${momentumPct}%`,
      hint: t(momentumPct === null ? 'summary.momentumMissing' : 'summary.momentumHint'),
      valueClassName: momentumTone(momentumPct)
    },
    {
      key: 'liquidity',
      label: t('summary.availableBalance'),
      value: formatAmount(summary.availableBalance),
      unit: currency,
      hint:
        summary.pendingPayout > 0
          ? t('summary.pendingHint', {
              amount: `${formatAmount(summary.pendingPayout)} ${currency}`
            })
          : t('summary.withdrawnHint', {
              amount: `${formatAmount(summary.withdrawnTotal)} ${currency}`
            }),
      valueClassName: summary.availableBalance >= 0 ? 'text-z-up' : 'text-z-down'
    },
    {
      key: 'held',
      label: t('summary.heldBalance'),
      value: formatAmount(summary.heldBalance),
      unit: currency,
      hint: t('summary.heldHint'),
      valueClassName: summary.heldBalance > 0 ? 'text-z-warn-text' : 'text-z-fg'
    },
    {
      key: 'clawback',
      label: t('summary.clawbackLoss'),
      value: `${summary.clawbackLoss > 0 ? '-' : ''}${formatAmount(summary.clawbackLoss)}`,
      unit: currency,
      hint: t('summary.clawbackRateHint', { rate: summary.clawbackRatePercent }),
      valueClassName: summary.clawbackLoss > 0 ? 'text-z-down' : 'text-z-up'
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
                {formatAmount(summary.netCashflow)} {currency}
              </span>
              <ZPill tone={isNetPositive ? 'up' : 'down'}>
                {isNetPositive ? <Icons.trendingUp size={13} /> : <Icons.trendingDown size={13} />}
                {isNetPositive ? t('briefing.netPositiveTag') : t('briefing.netNegativeTag')}
              </ZPill>
            </div>
            <p className='text-z-text2 m-0 max-w-[70ch] text-[13.5px] leading-relaxed text-pretty'>
              {t('briefing.headline', {
                active: summary.activeBranchesCount,
                unit: downlineUnit(briefing.tier),
                commission: formatAmount(summary.totalCommission),
                days: summary.commissionDays || PERIOD_DAYS[briefing.period],
                ...heldParams(summary.heldBalance),
                currency
              })}
            </p>
          </div>
        </div>

        <div className='border-z-line-soft grid grid-cols-2 gap-4 border-t pt-4 lg:grid-cols-3 xl:grid-cols-5'>
          {cells.map(({ key, ...cell }) => (
            <SummaryCell key={key} {...cell} />
          ))}
        </div>
      </ZCardBody>
    </ZCard>
  );
}
