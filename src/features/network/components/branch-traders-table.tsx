import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ZAvatar, ZTable, ZTd, ZTh } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import type { BranchTrader } from '../types';
import { buildTraderTradesHref, formatMetric } from '../format';
import { NotSignedIn } from './not-signed-in';

const COLUMNS = 4;
// Phones have no room for a fourth column, so the lots stand under the name there
const WIDE_ONLY = 'max-[700px]:hidden';
const PHONE_ONLY = 'min-[701px]:hidden';

interface BranchTradersTableProps {
  traders: BranchTrader[];
  // Named when nobody matches it
  query: string;
}

export function BranchTradersTable({ traders, query }: BranchTradersTableProps) {
  const t = useTranslations('network.branch.traders');

  return (
    <ZTable wrapperClassName='-mx-6 max-[700px]:-mx-4'>
      <thead>
        <tr>
          <ZTh>{t('trader')}</ZTh>
          <ZTh align='right' className={WIDE_ONLY}>
            {t('lot')}
          </ZTh>
          <ZTh align='right'>{t('traderReceived')}</ZTh>
          <ZTh align='right'>{t('youKeep')}</ZTh>
        </tr>
      </thead>
      <tbody>
        {traders.map((trader) => (
          <tr key={trader.id} className='relative'>
            {/* max-w-0 lets a long name truncate instead of widening the table */}
            <ZTd className='w-full max-w-0'>
              <span className='flex min-w-0 items-center gap-2.5'>
                <ZAvatar initials={trader.initials} tone={trader.tone} size='sm' />
                <span className='min-w-0'>
                  <Link
                    href={buildTraderTradesHref(trader.id)}
                    className="text-z-fg hover:text-z-fg block truncate text-[13px] font-medium after:absolute after:inset-0 after:content-['']"
                  >
                    {trader.name}
                  </Link>
                  <span className={cn(PHONE_ONLY, 'num text-z-muted block text-[11px]')}>
                    {t('lots', { lots: formatMetric(trader.lots) })}
                  </span>
                  {!trader.signedIn && <NotSignedIn />}
                </span>
              </span>
            </ZTd>
            <ZTd align='right' className={cn(WIDE_ONLY, 'text-[13px]')}>
              {formatMetric(trader.lots)}
            </ZTd>
            <ZTd align='right' className='text-[13px]'>
              {formatMetric(trader.traderReceived)}
            </ZTd>
            <ZTd align='right' className='text-z-primary-text text-[13px] font-semibold'>
              {formatMetric(trader.youKeep)}
            </ZTd>
          </tr>
        ))}
        {traders.length === 0 && (
          <tr>
            <ZTd colSpan={COLUMNS} className='text-z-muted py-8 text-center text-[13px]'>
              {t('empty', { query: query.trim() })}
            </ZTd>
          </tr>
        )}
      </tbody>
    </ZTable>
  );
}
