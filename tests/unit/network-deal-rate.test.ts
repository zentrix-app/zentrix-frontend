import { describe, expect, it } from 'bun:test';
import { parseRate } from '@/features/network/format';

describe('parseRate (user-spec §3/§7: 0–100, max 2 decimals)', () => {
  it('accepts whole and two-decimal rates', () => {
    expect(parseRate('70')).toBe(70);
    expect(parseRate('33.25')).toBe(33.25);
    expect(parseRate('72,5')).toBe(72.5);
    expect(parseRate('0')).toBe(0);
    expect(parseRate('100')).toBe(100);
  });

  it('rejects more than two decimals instead of rounding', () => {
    expect(parseRate('33.255')).toBeNull();
    expect(parseRate('70.001')).toBeNull();
  });

  it('rejects out-of-range, negative and non-numeric input', () => {
    expect(parseRate('100.01')).toBeNull();
    expect(parseRate('-1')).toBeNull();
    expect(parseRate('')).toBeNull();
    expect(parseRate('abc')).toBeNull();
    expect(parseRate('1e2')).toBeNull();
  });
});
