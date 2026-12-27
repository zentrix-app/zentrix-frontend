'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Icons } from '@/components/icons';
import {
  ZBar,
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZTable,
  ZTd,
  ZTh,
  type ZSpan
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { cn } from '@/lib/utils';
import type { SymbolMixItem } from '../types';
import { TOUCH_TARGET } from '@/lib/touch-target';

// Left out on phones, where the table would scroll sideways
const WIDE_ONLY = 'max-[700px]:hidden';

interface SymbolMixCardProps {
  items: SymbolMixItem[];
  currency: string;
  span?: ZSpan;
}

export function SymbolMixCard({ items, currency, span = 6 }: SymbolMixCardProps) {
  const t = useTranslations('cashflowAgent');

  return (
    <ZCard span={span} aria-label={t('symbols.title')}>
      <ZCardHeader
        title={t('symbols.title')}
        action={
          <span className='text-z-muted text-[12px]'>
            {t('symbols.subtitle', { count: items.length })}
          </span>
        }
      />
      <ZCardBody className='pt-2'>
        {items.length === 0 ? (
          <div className='border-z-line-soft bg-z-sunken flex flex-1 flex-col items-center justify-center gap-2 rounded-2xl border px-5 py-8 text-center'>
            <Icons.zTrades size={22} className='text-z-muted' />
            <div className='text-z-fg text-[14px] font-semibold'>{t('symbols.emptyTitle')}</div>
            <p className='text-z-muted m-0 max-w-[340px] text-[12.5px]'>{t('symbols.emptyDesc')}</p>
          </div>
        ) : (
          <ZTable wrapperClassName='-mx-6 max-[700px]:-mx-4'>
            <thead>
              <tr>
                <ZTh>{t('symbols.colSymbol')}</ZTh>
                <ZTh align='right'>{t('symbols.colLots')}</ZTh>
                <ZTh align='right'>{t('symbols.colNet')}</ZTh>
                <ZTh className={WIDE_ONLY}>{t('symbols.colShare')}</ZTh>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.symbol}>
                  <ZTd>
                    <Link
                      href={item.href}
                      className={cn(
                        TOUCH_TARGET,
                        'text-z-fg hover:text-z-primary-text inline-flex items-center gap-1.5 font-mono font-semibold'
                      )}
                    >
                      <span>{item.symbol}</span>
                      <span className='text-z-muted font-sans text-[11px] font-normal'>
                        ({item.tradesCount})
                      </span>
                    </Link>
                  </ZTd>
                  <ZTd align='right'>{formatAmount(item.lots)}</ZTd>
                  <ZTd
                    align='right'
                    className={cn(
                      'font-semibold',
                      item.netRebateUsd >= 0 ? 'text-z-up' : 'text-z-down'
                    )}
                  >
                    {formatAmount(item.netRebateUsd)} <span className={WIDE_ONLY}>{currency}</span>
                  </ZTd>
                  <ZTd className={WIDE_ONLY}>
                    <div className='flex min-w-[90px] items-center gap-2'>
                      <ZBar value={item.sharePercent} className='flex-1' />
                      <span className='num text-z-text2 w-10 text-right text-[12px]'>
                        {item.sharePercent}%
                      </span>
                    </div>
                  </ZTd>
                </tr>
              ))}
            </tbody>
          </ZTable>
        )}
      </ZCardBody>
    </ZCard>
  );
}
