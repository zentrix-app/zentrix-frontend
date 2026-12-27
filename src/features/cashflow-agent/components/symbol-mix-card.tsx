'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  ZCard,
  ZCardBody,
  ZCardHeader,
  ZTable,
  ZTd,
  ZTh,
  type ZSpan
} from '@/components/zentrix/primitives';
import { formatAmount } from '@/lib/format-number';
import { TOUCH_TARGET } from '@/lib/touch-target';
import { cn } from '@/lib/utils';
import type { SymbolMixItem } from '../types';

interface SymbolMixCardProps {
  items: SymbolMixItem[];
  currency: string;
  span?: ZSpan;
}

/** What the viewer earned per pair; a single pair would only repeat the total. */
export function SymbolMixCard({ items, currency, span = 6 }: SymbolMixCardProps) {
  const t = useTranslations('cashflowAgent.symbols');

  return (
    <ZCard span={span} aria-label={t('title')}>
      <ZCardHeader title={t('title')} />
      <ZCardBody className='pt-2'>
        <ZTable wrapperClassName='-mx-6 max-[700px]:-mx-4'>
          <thead>
            <tr>
              <ZTh>{t('colSymbol')}</ZTh>
              <ZTh align='right'>{t('colLots')}</ZTh>
              <ZTh align='right'>{t('colNet', { currency })}</ZTh>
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
                      'text-z-fg hover:text-z-primary-text font-mono font-semibold'
                    )}
                  >
                    {item.symbol}
                  </Link>
                </ZTd>
                <ZTd align='right'>{formatAmount(item.lots)}</ZTd>
                <ZTd
                  align='right'
                  className={cn('font-semibold', item.netRebateUsd < 0 && 'text-z-down-text')}
                >
                  {formatAmount(item.netRebateUsd)}
                </ZTd>
              </tr>
            ))}
          </tbody>
        </ZTable>
      </ZCardBody>
    </ZCard>
  );
}
