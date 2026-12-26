import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton } from '@/components/zentrix/primitives';
import { ZSegmented } from '@/components/zentrix/segmented';
import { cn } from '@/lib/utils';
import { PERIOD_OPTIONS } from '../constants';
import type { CashflowPeriod } from '../enums';

interface CashflowHeaderActionsProps {
  period: CashflowPeriod;
  onPeriodChange: (period: CashflowPeriod) => void;
  isRefreshing: boolean;
  onRefresh: () => void;
  onOpenChat: () => void;
}

export function CashflowHeaderActions({
  period,
  onPeriodChange,
  isRefreshing,
  onRefresh,
  onOpenChat
}: CashflowHeaderActionsProps) {
  const t = useTranslations('cashflowAgent');
  return (
    <div className='flex flex-wrap items-center gap-2.5'>
      <ZSegmented
        value={period}
        onValueChange={onPeriodChange}
        options={PERIOD_OPTIONS.map((value) => ({ value, label: t(`periods.${value}`) }))}
        ariaLabel={t('periods.ariaLabel')}
      />
      <ZButton variant='default' size='md' disabled={isRefreshing} onClick={onRefresh}>
        <Icons.refresh size={15} className={cn(isRefreshing && 'animate-spin')} />
        {t('header.refresh')}
      </ZButton>
      <ZButton variant='primary' size='md' onClick={onOpenChat}>
        <Icons.zAiAgent size={15} />
        {t('chat.openDrawerCta')}
      </ZButton>
    </div>
  );
}
