import { describe, expect, it } from 'bun:test';
import { formatMetric } from '@/features/network/format';
import {
  isRecent,
  sumMetrics,
  toMetric,
  toRate,
  withActiveDealFallback
} from '@/features/network/mappers';

describe('network figures', () => {
  it('tells a real zero from a missing value', () => {
    expect(toMetric('0')).toBe(0);
    expect(toMetric(undefined)).toBeNull();
    expect(toMetric('')).toBeNull();
    expect(toMetric('abc')).toBeNull();
    expect(formatMetric(0)).not.toBe('—');
    expect(formatMetric(null)).toBe('—');
  });

  it('gives no sum with an unknown part', () => {
    expect(sumMetrics([1, 2])).toBe(3);
    expect(sumMetrics([])).toBe(0);
    expect(sumMetrics([1, null])).toBeNull();
  });

  it('keeps a 0% deal', () => {
    expect(toRate('0', null)).toBe(0);
    expect(toRate(null, null)).toBeNull();
  });

  it('dates a deal only with a real start', () => {
    expect(withActiveDealFallback([], 70, null)).toEqual([]);
    expect(withActiveDealFallback([], 70, '2026-03-01T00:00:00Z')).toEqual([
      { rate: 70, from: '2026-03-01', to: null }
    ]);
  });

  it('counts 30 days as new, but not a missing date', () => {
    const now = '2026-12-10T00:00:00Z';
    expect(isRecent(null, now)).toBe(false);
    expect(isRecent('2026-11-11T00:00:00Z', now)).toBe(true);
    expect(isRecent('2026-11-09T00:00:00Z', now)).toBe(false);
  });
});
