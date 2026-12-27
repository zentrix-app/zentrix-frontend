'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { ZTable, ZTd, ZTh } from '@/components/zentrix/primitives';
import { formatAmount, formatSignedPercent } from '@/lib/format-number';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import type { ProductMetric } from '../types';

// Lots and commission per lot need more width than a phone has
const WIDE_ONLY = 'max-[700px]:hidden';
const UNKNOWN = '—';

interface ProductMetricsTableProps {
  products: ProductMetric[];
  currency: string;
  // False when there is no earlier period to compare with
  showChange: boolean;
}

export function ProductMetricsTable({ products, currency, showChange }: ProductMetricsTableProps) {
  const t = useTranslations('cashflowAgent.products');

  function renderChange({ changePercent, enoughData }: ProductMetric) {
    if (changePercent !== null) {
      return (
        <span className={cn('font-semibold', changePercent < 0 ? 'text-z-down' : 'text-z-up')}>
          {formatSignedPercent(changePercent)}
        </span>
      );
    }
    return (
      <span className='text-z-muted text-[12px]'>{enoughData ? UNKNOWN : t('fewTrades')}</span>
    );
  }

  return (
    <ZTable wrapperClassName='-mx-6 max-[700px]:-mx-4'>
      <thead>
        <tr>
          <ZTh>{t('colProduct')}</ZTh>
          <ZTh align='right' className={WIDE_ONLY}>
            {t('colLots')}
          </ZTh>
          <ZTh align='right' className={WIDE_ONLY}>
            {t('colPerLot', { currency })}
          </ZTh>
          <ZTh align='right'>{t('colNet', { currency })}</ZTh>
          {showChange && <ZTh align='right'>{t('colChange')}</ZTh>}
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <tr key={product.symbol}>
            <ZTd>
              <Link
                href={product.href}
                className={cn(
                  TOUCH_TARGET,
                  'text-z-fg hover:text-z-primary-text block font-mono font-semibold'
                )}
              >
                {product.symbol}
              </Link>
              <span className='text-z-muted text-[11px]'>
                {t('trades', { count: product.trades })}
              </span>
            </ZTd>
            <ZTd align='right' className={WIDE_ONLY}>
              {formatAmount(product.lots)}
            </ZTd>
            <ZTd align='right' className={WIDE_ONLY}>
              {product.netPerLotUsd === null ? UNKNOWN : formatAmount(product.netPerLotUsd)}
            </ZTd>
            <ZTd align='right' className={cn('font-semibold', product.netUsd < 0 && 'text-z-down')}>
              {formatAmount(product.netUsd)}
            </ZTd>
            {showChange && <ZTd align='right'>{renderChange(product)}</ZTd>}
          </tr>
        ))}
      </tbody>
    </ZTable>
  );
}
