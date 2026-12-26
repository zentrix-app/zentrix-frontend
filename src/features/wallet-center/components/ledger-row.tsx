import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZTd, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { changeClass } from '../ledger';
import { LedgerEntryType, type LedgerBalanceMove, type LedgerEntry } from '../ledger-types';

interface LedgerRowProps {
  entry: LedgerEntry;
  incomeLabel: string;
  nested?: boolean;
}

/** Balance after the entry, with what the entry changed under it. */
function BalanceCell({ change, after }: LedgerBalanceMove) {
  return (
    <ZTd align='right' className='align-top'>
      <div
        className={cn(
          'text-[13px]',
          change === 0 ? 'text-z-muted' : 'font-semibold',
          after < 0 && 'text-z-down-text'
        )}
      >
        {after < 0 ? formatSigned(after) : formatAmount(after)}
      </div>
      {change !== 0 && (
        <div className={cn('text-[12px] font-medium', changeClass(change))}>
          {formatSigned(change)}
        </div>
      )}
    </ZTd>
  );
}

export function LedgerRow({ entry, incomeLabel, nested = false }: LedgerRowProps) {
  const t = useTranslations('settingsCenter.ledger');
  const tReason = useTranslations('trade.reasons');
  const typeLabel = entry.type === LedgerEntryType.INCOME ? incomeLabel : t(`types.${entry.type}`);
  const reason = entry.clawbackReason ? tReason(entry.clawbackReason) : entry.note;

  return (
    <tr className={cn(nested && '[&>td]:bg-z-sunken')}>
      <ZTd className='num text-z-muted align-top text-[12px] leading-5 max-[700px]:hidden'>
        {entry.at}
      </ZTd>
      <ZTd className='align-top max-[700px]:pl-4'>
        <div className='text-[13px] font-medium'>{typeLabel}</div>
        <div className='num text-z-muted text-[12px] min-[701px]:hidden'>{entry.at}</div>
        {entry.reference && (
          <div className='text-z-muted font-mono text-[12px]'>
            {entry.href ? (
              <Link href={entry.href} className={zText.link}>
                {entry.reference}
              </Link>
            ) : (
              entry.reference
            )}
          </div>
        )}
        {reason && (
          <div className='text-z-muted max-w-[280px] max-[700px]:max-w-[150px] text-[12px] break-words whitespace-normal'>
            {t('reason', { reason })}
          </div>
        )}
      </ZTd>
      <BalanceCell {...entry.held} />
      <BalanceCell {...entry.available} />
      <BalanceCell {...entry.processing} />
    </tr>
  );
}
