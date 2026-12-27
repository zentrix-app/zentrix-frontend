import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZTd, zText } from '@/components/zentrix/primitives';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import { changeClass, ledgerAmounts } from '../ledger';
import { LedgerBucket, LedgerEntryType, type LedgerEntry } from '../ledger-types';

interface LedgerRowProps {
  entry: LedgerEntry;
  incomeLabel: string;
  nested?: boolean;
}

export function LedgerRow({ entry, incomeLabel, nested = false }: LedgerRowProps) {
  const t = useTranslations('settingsCenter.ledger');
  const tReason = useTranslations('trade.reasons');
  const typeLabel = entry.type === LedgerEntryType.INCOME ? incomeLabel : t(`types.${entry.type}`);
  const reason = entry.clawbackReason ? tReason(entry.clawbackReason) : entry.note;
  const { after } = entry.available;

  return (
    <tr className={cn(nested && '[&>td]:bg-z-sunken')}>
      <ZTd className='num text-z-muted align-top text-[12px] leading-5 max-[700px]:hidden'>
        {entry.at}
      </ZTd>
      <ZTd className='align-top max-[700px]:pl-4 max-[700px]:whitespace-normal'>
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
          <div className='text-z-muted max-w-[280px] text-[12px] break-words whitespace-normal'>
            {t('reason', { reason })}
          </div>
        )}
      </ZTd>
      <ZTd align='right' className='align-top'>
        {ledgerAmounts(entry).map(({ bucket, value }) => (
          <div key={bucket}>
            <div
              className={cn(
                'text-[13px] font-semibold',
                // The available balance paid for a withdrawal when it was requested
                bucket === LedgerBucket.PROCESSING ? 'text-z-muted' : changeClass(value)
              )}
            >
              {formatSigned(value)}
            </div>
            <div className='text-z-muted text-[12px]'>{t(`columns.${bucket}`)}</div>
          </div>
        ))}
      </ZTd>
      <ZTd
        align='right'
        className={cn('align-top text-[13px]', after < 0 ? 'text-z-down-text' : 'text-z-text2')}
      >
        {after < 0 ? formatSigned(after) : formatAmount(after)}
      </ZTd>
    </tr>
  );
}
