import Link from 'next/link';
import { getTranslations } from 'next-intl/server';

import { Icons } from '@/components/icons';
import {
  ZAvatar,
  ZCard,
  ZCardHeader,
  ZPill,
  ZTable,
  ZTd,
  ZTh
} from '@/components/zentrix/primitives';
import { ROUTES } from '@/config/routes';
import { formatAmount } from '@/lib/format-number';
import type { TopTrader } from '../api/types';

interface TopTradersTableProps {
  traders: TopTrader[];
}

export async function TopTradersTable({ traders }: TopTradersTableProps) {
  const t = await getTranslations('home.f1.topTraders');

  return (
    <ZCard span={8} aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          <Link
            href={ROUTES.DASHBOARD.NETWORK}
            className='text-z-primary-text hover:text-z-fg inline-flex items-center gap-1 text-[12px] font-semibold'
          >
            {t('openBranch')} <Icons.zChevronRight size={14} />
          </Link>
        }
      />
      <div className='mt-2'>
        <ZTable>
          <thead>
            <tr>
              <ZTh>{t('colTrader')}</ZTh>
              <ZTh align='right'>{t('colLot')}</ZTh>
              <ZTh align='right'>{t('colTraderReceives')}</ZTh>
              <ZTh align='right'>{t('colKeep')}</ZTh>
            </tr>
          </thead>
          <tbody>
            {traders.map((trader) => (
              <tr key={trader.id}>
                <ZTd>
                  <Link
                    href={ROUTES.DASHBOARD.NETWORK}
                    className='text-z-fg flex items-center gap-3'
                  >
                    <ZAvatar initials={trader.initials} tone={trader.tone} size='sm' />
                    <span className='font-semibold'>{trader.name}</span>
                    {trader.isNew && (
                      <ZPill tone='info' className='h-5 px-2 text-[11px]'>
                        {t('new')}
                      </ZPill>
                    )}
                  </Link>
                </ZTd>
                <ZTd align='right'>{formatAmount(trader.lots)}</ZTd>
                <ZTd align='right' className='text-z-text2'>
                  {formatAmount(trader.traderAmount)}
                </ZTd>
                <ZTd align='right' className='font-bold'>
                  {formatAmount(trader.keepAmount)}
                </ZTd>
              </tr>
            ))}
          </tbody>
        </ZTable>
      </div>
    </ZCard>
  );
}
