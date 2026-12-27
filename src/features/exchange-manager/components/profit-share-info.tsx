import { useTranslations } from 'next-intl';
import { formatPercent } from '@/lib/format-number';

interface ProfitShareInfoProps {
  // Share from the API's tree node; undefined means no deal yet
  share?: number;
}

/** F0-only read-out of the selected F1's share; edits go through the real R1 deal flow. */
export function ProfitShareInfo({ share }: ProfitShareInfoProps) {
  const t = useTranslations('exchange.leftMetrics');

  return (
    <div className='mt-5 pt-4 border-t border-border/10 space-y-2 relative z-10 animate-in fade-in slide-in-from-top-1 duration-200'>
      <span className='text-[10px] text-muted-foreground/60 uppercase font-black tracking-wider block'>
        {t('f1ShareConfig')}
      </span>
      <div className='flex items-center justify-between p-2 rounded-xl bg-muted/10 border border-border/30'>
        <span className='text-xs font-bold text-foreground font-sans'>{t('profitShareLabel')}</span>
        <span className='font-mono font-black text-xs text-primary'>
          {share === undefined ? t('noDealYet') : t('rateOfTotal', { rate: formatPercent(share) })}
        </span>
      </div>
    </div>
  );
}
