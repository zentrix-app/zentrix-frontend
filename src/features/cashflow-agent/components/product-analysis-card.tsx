'use client';

import { useTranslations } from 'next-intl';

import { Icons } from '@/components/icons';
import { ZCard, ZCardBody, ZCardHeader, ZNote } from '@/components/zentrix/primitives';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { CashflowPeriod, ProductInsightKind, TrendDirection } from '../enums';
import type { ProductAnalysis, ProductInsight } from '../types';
import { InsightTile } from './insight-tile';
import { ProductMetricsTable } from './product-metrics-table';

interface ProductAnalysisCardProps {
  analysis: ProductAnalysis;
  period: CashflowPeriod;
  currency: string;
  onAskAi: (prompt: string) => void;
}

function metricOf(insight: ProductInsight, currency: string): string {
  if (insight.kind === ProductInsightKind.TREND) {
    const sign = insight.direction === TrendDirection.DOWN ? -1 : 1;
    return `${formatSigned(sign * insight.impactUsd)} ${currency}`;
  }
  if (insight.percent !== null) return formatPercent(insight.percent);
  return `${formatAmount(insight.impactUsd)} ${currency}`;
}

/** Which products changed the member's commission, why, and what to do about it. */
export function ProductAnalysisCard({
  analysis,
  period,
  currency,
  onAskAi
}: ProductAnalysisCardProps) {
  const t = useTranslations('cashflowAgent.products');
  const { comparable, insights, minTrades, products } = analysis;

  // One product without a finding is the member's whole amount again
  if (products.length === 1 && insights.length === 0) return null;

  function note(): string | null {
    if (products.length === 0) return t('empty');
    if (!comparable) {
      return period === CashflowPeriod.SEVEN_DAYS
        ? t('notComparable')
        : t('notComparableTryShorter');
    }
    return insights.length === 0 ? t('noFindings', { minTrades }) : null;
  }

  const noteText = note();

  return (
    <ZCard span={12} aria-label={t('title')}>
      <ZCardHeader
        title={t('title')}
        action={
          comparable && (
            <span className='text-z-muted text-[12px]'>{t(`comparedWith.${period}`)}</span>
          )
        }
      />
      <ZCardBody className='gap-4 pt-3 max-[700px]:gap-3'>
        {noteText && (
          <ZNote className='text-z-text2'>
            <Icons.zInfo size={14} className='text-z-muted mt-0.5 shrink-0' />
            <span>{noteText}</span>
          </ZNote>
        )}
        {insights.length > 0 && (
          <div className='grid grid-cols-1 gap-3 md:grid-cols-2'>
            {insights.map((insight) => (
              <InsightTile
                key={insight.id}
                severity={insight.severity}
                title={insight.title}
                summary={insight.summary}
                metric={metricOf(insight, currency)}
                recommendation={insight.recommendation}
                href={insight.href}
                linkLabel={t('viewTrades')}
                onAskAi={() => onAskAi(t('askPrompt', { symbol: insight.symbol }))}
              />
            ))}
          </div>
        )}
        {products.length > 0 && (
          <ProductMetricsTable products={products} currency={currency} showChange={comparable} />
        )}
      </ZCardBody>
    </ZCard>
  );
}
