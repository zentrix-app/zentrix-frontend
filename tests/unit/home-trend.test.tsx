import React from 'react';
import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));

const { TrendPill } = await import('@/features/home/components/trend-pill');
const { TradingAccountsCard } = await import('@/features/home/components/trading-accounts-card');

describe('home figures', () => {
  it('points the trend down for a negative change', () => {
    expect(renderToStaticMarkup(<TrendPill text='-4.5%' />)).toContain('▼');
    expect(renderToStaticMarkup(<TrendPill text='+4.5%' />)).toContain('▲');
  });

  it('shows no account count while the accounts are unknown', () => {
    const unknown = renderToStaticMarkup(<TradingAccountsCard accounts={null} />);
    expect(unknown).not.toContain('count{');
    expect(renderToStaticMarkup(<TradingAccountsCard accounts={[]} />)).toContain(
      '"count":0'.replaceAll('"', '&quot;')
    );
  });
});
