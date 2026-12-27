import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { CashflowPeriod } from '@/features/cashflow-agent/enums';
import { mapBriefingDto } from '@/features/cashflow-agent/mappers';
import { CashflowBriefingDtoSchema } from '@/features/cashflow-agent/schema';
import type { ProductAnalysis } from '@/features/cashflow-agent/types';
import { PersonaTier } from '@/lib/view-persona';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { ProductAnalysisCard } =
  await import('@/features/cashflow-agent/components/product-analysis-card');

const briefing = {
  health_score: 80,
  health_status: 'healthy',
  headline: 'x',
  summary: {
    total_commission: '1',
    total_volume_lots: '1',
    available_balance: '1',
    pending_payout: '0',
    withdrawn_total: '0',
    net_cashflow: '1',
    active_branches_count: 1
  }
};

// Shapes as ai-svc sends them: decimals are strings, unknown figures are null
const product = (symbol: string, change: string | null, enough: boolean) => ({
  symbol,
  trades: enough ? 40 : 3,
  previous_trades: 60,
  lots: '50',
  net_usd: '500',
  previous_net_usd: null,
  net_per_lot_usd: null,
  change_percent: change,
  enough_data: enough,
  href: `/dashboard/trades?q=${symbol}`
});
const insight = (kind: string, extra: object) => ({
  id: `product-${kind}`,
  kind,
  severity: 'warning',
  symbol: 'XAUUSD',
  title: `${kind} title`,
  summary: 's',
  recommendation: `${kind} advice`,
  impact_usd: '520.5',
  href: '/dashboard/trades?agentId=a&q=XAUUSD',
  ...extra
});

function parse(analysis: unknown): ProductAnalysis | null {
  const dto = CashflowBriefingDtoSchema.parse({ ...briefing, product_analysis: analysis });
  return mapBriefingDto(dto, PersonaTier.F0, CashflowPeriod.THIRTY_DAYS).productAnalysis;
}

function render(analysis: unknown, period = CashflowPeriod.THIRTY_DAYS): string {
  const parsed = parse(analysis);
  if (!parsed) throw new Error('expected an analysis');
  return renderToStaticMarkup(
    <ProductAnalysisCard
      analysis={parsed}
      period={period}
      currency='USD'
      onAskAi={() => undefined}
    />
  );
}

describe('product analysis', () => {
  it('is absent for traders and on backends that do not send it', () => {
    expect(parse(null)).toBeNull();
    expect(parse(undefined)).toBeNull();
  });

  it('tells no change from an unknown one, and keeps a fall on few trades', () => {
    const html = render({
      min_trades: 20,
      comparable: true,
      products: [
        product('FLAT', '0', true),
        product('NEW', null, false),
        product('STOPPED', '-95', false)
      ],
      insights: []
    });
    expect(html).toContain('0%');
    expect(html.match(/products\.fewTrades/g)).toHaveLength(1);
    expect(html).toContain('−95%');
    expect(html).toContain('products.noFindings{&quot;minTrades&quot;:20}');
  });

  it('signs a trend by its direction and shows a rate for the other findings', () => {
    const html = render({
      min_trades: 20,
      comparable: true,
      products: [product('XAUUSD', '-43.3', true)],
      insights: [
        insight('trend', { direction: 'down', percent: '43.3' }),
        insight('dependency', { percent: '65' }),
        insight('quality', {})
      ]
    });
    expect(html).toContain('−520.50 USD');
    expect(html).toContain('>65%<');
    expect(html).toContain('>520.50 USD<');
    expect(html).toContain('trend advice');
    expect(html).not.toContain('products.noFindings');
  });

  it('is hidden for a single product without a finding', () => {
    const single = { min_trades: 20, comparable: true, products: [product('XAUUSD', '5', true)] };
    expect(render({ ...single, insights: [] })).toBe('');
    expect(render({ ...single, insights: [insight('quality', {})] })).toContain('colChange');
  });

  it('suggests a shorter period only when there is one', () => {
    const analysis = {
      min_trades: 20,
      comparable: false,
      products: [product('XAUUSD', null, true), product('EURUSD', null, true)],
      insights: []
    };
    expect(render(analysis)).toContain('products.notComparableTryShorter');
    expect(render(analysis)).not.toMatch(/colChange|comparedWith/);
    expect(render(analysis, CashflowPeriod.SEVEN_DAYS)).not.toContain('TryShorter');
  });
});
