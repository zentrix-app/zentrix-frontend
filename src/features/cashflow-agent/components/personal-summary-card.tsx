import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZButton, ZCard, ZCardBody, zText } from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatDay } from '@/features/network/format';
import { dayKeyOf } from '@/features/trades/date-range';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { PERIOD_DAYS } from '../constants';
import { resolvePersonalNote } from '../personal-note';
import type { CashflowBriefing, TradeActivity } from '../types';
import { PersonalNote } from './personal-note';
import { SummaryCell } from './summary-cell';

interface PersonalSummaryCardProps {
  briefing: CashflowBriefing;
  activity: TradeActivity | null;
}

/** What a trader earned, what can be withdrawn, and the one thing to notice. */
export function PersonalSummaryCard({ briefing, activity }: PersonalSummaryCardProps) {
  const t = useTranslations('cashflowAgent');
  const { summary, period, generatedAt } = briefing;
  const { currency, momentumPct } = summary;

  const latestDay = activity?.latestAt ? formatDay(dayKeyOf(activity.latestAt)) : '';
  const facts = [
    activity && t('personal.trades', { count: activity.count }),
    // Live synthesis counts lots over another window than the rebate
    summary.commissionDays === undefined &&
      t('personal.lots', { lots: formatAmount(summary.totalVolumeLots) }),
    latestDay && t('personal.latestTrade', { day: latestDay })
  ].filter(Boolean);

  // Money that is there only sometimes: a zero says nothing to a trader
  const extras = [
    {
      key: 'held',
      amount: summary.heldBalance,
      label: t('summary.heldBalance'),
      hint: t('summary.heldHint'),
      valueClassName: 'text-z-warn-text'
    },
    {
      key: 'pending',
      amount: summary.pendingPayout,
      label: t('personal.pending'),
      hint: t('personal.pendingHint'),
      valueClassName: 'text-z-fg'
    },
    {
      key: 'clawback',
      amount: -summary.clawbackLoss,
      label: t('personal.clawback'),
      hint: t('summary.clawbackRateHint', { rate: summary.clawbackRatePercent }),
      valueClassName: 'text-z-down'
    }
  ].filter((cell) => cell.amount !== 0);

  const note = resolvePersonalNote({ activity, momentumPct, now: Date.parse(generatedAt) });
  const title = t('personal.rebate', { days: summary.commissionDays || PERIOD_DAYS[period] });

  return (
    <ZCard tint span={12} aria-label={title}>
      <ZCardBody className='gap-4 pt-5'>
        <div className='flex flex-col gap-1.5'>
          <h2 className={cn(zText.eyebrow, 'm-0')}>{title}</h2>
          <span
            className={cn(
              'num text-[40px] leading-[1.06] font-bold tracking-[-0.03em] max-[520px]:text-[30px]',
              summary.totalCommission < 0 ? 'text-z-down' : 'text-z-up'
            )}
          >
            {formatAmount(summary.totalCommission)} {currency}
          </span>
          {facts.length > 0 && (
            <p className='text-z-muted num m-0 text-[12.5px]'>{facts.join(' · ')}</p>
          )}
        </div>

        <div className='border-z-line-soft flex items-center justify-between gap-3 border-t pt-4'>
          <SummaryCell
            label={t('summary.availableBalance')}
            value={formatAmount(summary.availableBalance)}
            unit={currency}
            hint={t('summary.withdrawnHint', {
              amount: `${formatAmount(summary.withdrawnTotal)} ${currency}`
            })}
            valueClassName={summary.availableBalance < 0 ? 'text-z-down' : 'text-z-fg'}
          />
          <ZButton asChild variant='default' size='md' className='shrink-0'>
            <Link href={ROUTES.DASHBOARD.WALLET}>{t('personal.openWallet')}</Link>
          </ZButton>
        </div>

        {extras.length > 0 && (
          <div className='border-z-line-soft grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-3'>
            {extras.map(({ key, amount, ...cell }) => (
              <SummaryCell key={key} value={formatAmount(amount)} unit={currency} {...cell} />
            ))}
          </div>
        )}

        {note && (
          <PersonalNote
            kind={note}
            latestDay={latestDay}
            changePercent={Math.abs(momentumPct ?? 0)}
          />
        )}
      </ZCardBody>
    </ZCard>
  );
}
