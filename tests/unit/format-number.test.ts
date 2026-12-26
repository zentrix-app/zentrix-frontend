import { describe, expect, it } from 'bun:test';
import {
  formatAmount,
  formatPercent,
  formatSigned,
  formatSignedPercent
} from '@/lib/format-number';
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

  it('formatSignedPercent prefixes positive values with a plus sign', () => {
    expect(formatSignedPercent(12.4)).toBe('+12.4%');
    expect(formatSignedPercent(70)).toBe('+70%');
  });

  it('formatSignedPercent prefixes negative values with a true minus sign', () => {
    expect(formatSignedPercent(-12.4)).toBe('−12.4%');
    expect(formatSignedPercent(-60)).toBe('−60%');
  });

  it('formatSignedPercent leaves zero unsigned', () => {
    expect(formatSignedPercent(0)).toBe('0%');
    expect(formatSignedPercent(-0)).toBe('0%');
    expect(formatSignedPercent('0')).toBe('0%');
  });

  it('formatSignedPercent leaves values that round to zero unsigned', () => {
    expect(formatSignedPercent(0.004)).toBe('0%');
    expect(formatSignedPercent(-0.004)).toBe('0%');
  });

  it('formatSignedPercent returns 0% for invalid input without throwing', () => {
    expect(formatSignedPercent(undefined)).toBe('0%');
    expect(formatSignedPercent(null)).toBe('0%');
    expect(formatSignedPercent('')).toBe('0%');
    expect(formatSignedPercent('abc')).toBe('0%');
    expect(formatSignedPercent(Number.NaN)).toBe('0%');
    expect(formatSignedPercent(Number.POSITIVE_INFINITY)).toBe('0%');
    expect(formatSignedPercent(Number.NEGATIVE_INFINITY)).toBe('0%');
  });

  it('formatSignedPercent keeps up to 2 decimals without trailing zeros', () => {
    expect(formatSignedPercent(33.256)).toBe('+33.26%');
    expect(formatSignedPercent(-72.5)).toBe('−72.5%');
  });

  it('formatSignedPercent treats numeric strings like numbers', () => {
    expect(formatSignedPercent('12.4')).toBe('+12.4%');
    expect(formatSignedPercent('-12.4')).toBe('−12.4%');
    expect(formatSignedPercent('-72.50')).toBe('−72.5%');
  });

  it('formatRate in network/format handles various inputs safely', () => {
    expect(formatRate(40)).toBe('40%');
    expect(formatRate('40')).toBe('40%');
    expect(formatRate(undefined)).toBe('0%');
    expect(formatRate(null)).toBe('0%');
  });
});
