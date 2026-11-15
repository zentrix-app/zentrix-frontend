import { describe, expect, it } from 'bun:test';
import {
  exchangeKeys,
  useBrokers,
  useBrokerMetrics,
  useBrokerTree,
  useBrokerTransactions
} from '@/features/exchange-manager/api/queries';

describe('Exchange React Query Keys and Hooks', () => {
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
    expect(exchangeKeys.transactions('exness', 'F2-A', 'day', 'query')).toEqual([
      'brokers',
      'transactions',
      'exness',
      'F2-A',
      'day',
      'query'
    ]);
  });

  it('exports all standard exchange hooks as functions', () => {
    expect(typeof useBrokers).toBe('function');
    expect(typeof useBrokerMetrics).toBe('function');
    expect(typeof useBrokerTree).toBe('function');
    expect(typeof useBrokerTransactions).toBe('function');
  });
});
