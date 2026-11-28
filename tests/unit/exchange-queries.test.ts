import { describe, expect, it } from 'bun:test';
import { exchangeKeys } from '@/features/exchange-manager/queries';

describe('Exchange React Query keys', () => {
  it('generates consistent exchange query keys', () => {
    expect(exchangeKeys.all).toEqual(['brokers']);
    expect(exchangeKeys.list()).toEqual(['brokers', 'list']);
    expect(exchangeKeys.tree('binance')).toEqual(['brokers', 'tree', 'binance']);
    expect(exchangeKeys.tree(null)).toEqual(['brokers', 'tree', 'all']);
    expect(exchangeKeys.metrics('okx', 'F1-X', 'month')).toEqual([
      'brokers',
      'metrics',
      'okx',
      'F1-X',
      'month'
    ]);
  });

  it('keys transactions by every filter the request uses, including page', () => {
    expect(exchangeKeys.transactions('exness', 'F2-A', 'day', 'query', 3)).toEqual([
      'brokers',
      'transactions',
      'exness',
      'F2-A',
      'day',
      'query',
      3
    ]);
    expect(exchangeKeys.transactions('exness', undefined, 'month')).toEqual([
      'brokers',
      'transactions',
      'exness',
      'root',
      'month',
      '',
      1
    ]);
  });
});
