import { useTranslations } from 'next-intl';
import { ZTd } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { changeClass } from '../ledger';
import { LedgerEntryType, type LedgerEntry } from '../types';

interface LedgerRowProps {
  entry: LedgerEntry;
  incomeLabel: string;
  nested?: boolean;
}

export function LedgerRow({ entry, incomeLabel, nested = false }: LedgerRowProps) {
  const t = useTranslations('settingsCenter.ledger');
  const typeLabel = entry.type === LedgerEntryType.INCOME ? incomeLabel : t(`types.${entry.type}`);
  // Success rows only move Processing, so spell that out under the reference
  const processingNote =
    entry.availableChange === 0 && entry.processingChange !== 0
      ? ` · ${t('processingNote', { amount: formatSigned(entry.processingChange) })}`
      : '';

  return (
    <tr className={cn(nested && '[&>td]:bg-z-sunken')}>
      <ZTd className='num text-z-muted'>{entry.at}</ZTd>
      <ZTd>
        <div className='text-[13px] font-medium'>{typeLabel}</div>
        <div className='text-z-muted font-mono text-[11px]'>
          {entry.reference}
          {processingNote}
        </div>
      </ZTd>
      <ZTd align='right' className={cn('font-semibold', changeClass(entry.availableChange))}>
        {formatSigned(entry.availableChange)}
      </ZTd>
      <ZTd align='right' className={cn(entry.availableAfter < 0 && 'text-z-down-text')}>
        {entry.availableAfter < 0
          ? formatSigned(entry.availableAfter)
          : formatAmount(entry.availableAfter)}
      </ZTd>
      <ZTd align='right' className={cn(entry.processingAfter === 0 && 'text-z-muted')}>
        {formatAmount(entry.processingAfter)}
      </ZTd>
    </tr>
  );
}
