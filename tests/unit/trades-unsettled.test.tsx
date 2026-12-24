import { describe, expect, it, mock } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { mapRecentTrades } from '@/features/home/trade-mappers';
import { tradesResponseSchema } from '@/features/home/schema';
import { echoTranslator } from '../helpers/element-tree';

mock.module('next-intl', () => ({ useTranslations: echoTranslator }));
const { RecentTradesTable } = await import('@/features/home/components/recent-trades-table');

const recent = (status: string, rebateUsd: number, type = 'REBATE') =>
  mapRecentTrades(
    tradesResponseSchema.parse([
      { ticket: '1', type, status, rebateUsd, lots: 1, symbol: 'XAUUSD' }
    ])
  );

describe('recent trades before the commission is posted', () => {
  it.each([
    ['PENDING', 'pending'],
    ['FAILED', 'failed']
  ])('%s shows its status and a dash instead of 0', (status, expected) => {
    const trades = recent(status, 0);
    expect(String(trades[0].status)).toBe(expected);
    const html = renderToStaticMarkup(<RecentTradesTable trades={trades} />);
    expect(html).toContain(`status.${expected}`);
    expect(html).toContain('—');
    expect(html).not.toContain('0.00');
  });

  it('settled rows keep their amount and status', () => {
    expect(String(recent('PROCESSED', 0)[0].status)).toBe('received');
    expect(String(recent('PROCESSED', -2, 'CLAWBACK')[0].status)).toBe('clawback');
    const html = renderToStaticMarkup(<RecentTradesTable trades={recent('PROCESSED', 0)} />);
    expect(html).not.toContain('—');
  });
});
