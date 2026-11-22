import { describe, expect, it } from 'bun:test';
import { formatAmount, formatPercent, formatSigned } from '@/lib/format-number';
import { formatRate } from '@/features/network/format';

describe('format-number resilient helpers', () => {
  it('formatPercent handles numbers, strings, undefined, null, and NaN without throwing', () => {
    expect(formatPercent(12.4)).toBe('12.4%');
    expect(formatPercent(70)).toBe('70%');
    expect(formatPercent('12.4')).toBe('12.4%');
    expect(formatPercent('70')).toBe('70%');
    expect(formatPercent(0)).toBe('0%');
    expect(formatPercent('0')).toBe('0%');
    expect(formatPercent(undefined)).toBe('0%');
    expect(formatPercent(null)).toBe('0%');
    expect(formatPercent('')).toBe('0%');
    expect(formatPercent(Number.NaN)).toBe('0%');
  });

  it('formatAmount handles numbers, strings, undefined, null, and NaN without throwing', () => {
    expect(formatAmount(4812.36)).toBe('4,812.36');
    expect(formatAmount('4812.36')).toBe('4,812.36');
    expect(formatAmount(undefined)).toBe('0.00');
    expect(formatAmount(null)).toBe('0.00');
    expect(formatAmount('')).toBe('0.00');
    expect(formatAmount(Number.NaN)).toBe('0.00');
  });

  it('formatSigned handles numbers, strings, undefined, null, and NaN without throwing', () => {
    expect(formatSigned(30)).toBe('+30.00');
    expect(formatSigned(-60)).toBe('−60.00');
    expect(formatSigned('30')).toBe('+30.00');
    expect(formatSigned('-60')).toBe('−60.00');
    expect(formatSigned(undefined)).toBe('0.00');
    expect(formatSigned(null)).toBe('0.00');
  });

  it('formatRate in network/format handles various inputs safely', () => {
    expect(formatRate(40)).toBe('40%');
    expect(formatRate('40')).toBe('40%');
    expect(formatRate(undefined)).toBe('0%');
    expect(formatRate(null)).toBe('0%');
  });
});
