import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import { ZButton, zPhoneIconOnly } from '@/components/zentrix/primitives';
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
    <div className='flex flex-wrap items-center gap-2.5 max-[700px]:gap-2'>
      <ZSegmented
        value={period}
        onValueChange={onPeriodChange}
        options={PERIOD_OPTIONS.map((value) => ({ value, label: t(`periods.${value}`) }))}
        ariaLabel={t('periods.ariaLabel')}
      />
      <ZButton
        className='w-10 px-0 pointer-coarse:w-11'
        aria-label={t('header.refresh')}
        title={t('header.refresh')}
        disabled={isRefreshing}
        onClick={onRefresh}
      >
        <Icons.refresh size={15} className={cn(isRefreshing && 'animate-spin')} />
      </ZButton>
      <ZButton variant='primary' className={zPhoneIconOnly.button} onClick={onOpenChat}>
        <Icons.zAiAgent size={15} />
        <span className={zPhoneIconOnly.label}>{t('chat.openDrawerCta')}</span>
      </ZButton>
    </div>
  );
}
