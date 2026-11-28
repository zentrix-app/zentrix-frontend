import { useTranslations } from 'next-intl';

import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { CommissionPoint } from '../types';

const TOOLTIP_OFFSET_PX = 14;
const TOOLTIP_TOP_NUDGE_PX = 10;

interface CommissionChartTooltipProps {
  point: CommissionPoint;
  currency: string;
  left: string;
  top: number;
  flip: boolean;
  isInstant: boolean;
}

/** GPU translate3d tooltip: zero jitter and no layout reflow. */
export function CommissionChartTooltip({
  point,
  currency,
  left,
  top,
  flip,
  isInstant
}: CommissionChartTooltipProps) {
  const t = useTranslations('home');
  const delta = point.value - point.previousValue;
  const y = Math.max(0, top - TOOLTIP_TOP_NUDGE_PX).toFixed(1);
  const x = flip ? `calc(-100% - ${TOOLTIP_OFFSET_PX}px)` : `${TOOLTIP_OFFSET_PX}px`;

  return (
    <div
      role='status'
      aria-live='polite'
      className={cn(
        'bg-z-surface border-z-line shadow-z-pop pointer-events-none absolute top-0 left-0 rounded-xl border px-3 py-2 whitespace-nowrap will-change-transform',
        isInstant ? 'transition-none' : 'transition-transform duration-200 ease-out'
      )}
      style={{ transform: `translate3d(${x}, ${y}px, 0)`, left }}
    >
      <div className='text-z-muted text-[11px]'>
        {t('commission.tooltipDate', {
          weekday: t(`weekdays.${point.weekday}`),
          date: point.date
        })}
      </div>
      <div className='num text-[15px] font-bold'>
        {formatAmount(point.value)}{' '}
        <span className='text-z-muted text-[11px] font-medium'>{currency}</span>
      </div>
      <div className={cn('num text-[11px]', delta >= 0 ? 'text-z-up-text' : 'text-z-down-text')}>
        {t('commission.tooltipDelta', {
          delta: formatSigned(delta),
          date: point.previousDate
        })}
      </div>
    </div>
  );
}
