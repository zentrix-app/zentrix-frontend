import { describe, expect, it } from 'bun:test';
import { cn, formatBytes, formatCurrency } from '@/lib/utils';

describe('src/lib/utils', () => {
  describe('cn', () => {
    it('merges class names correctly', () => {
      expect(cn('px-2 py-1', 'bg-blue-500')).toBe('px-2 py-1 bg-blue-500');
      expect(cn('p-4', 'p-2')).toBe('p-2');
    });
  });

  describe('formatBytes', () => {
    it('formats bytes properly', () => {
      expect(formatBytes(0)).toBe('0 Byte');
      expect(formatBytes(1024)).toBe('1 KB');
    });
  });

  describe('formatCurrency', () => {
    it('returns $0 for undefined, null, or NaN', () => {
      expect(formatCurrency()).toBe('$0');
      expect(formatCurrency(null)).toBe('$0');
      expect(formatCurrency(NaN)).toBe('$0');
    });

    it('formats numbers with default 0 decimals in USD', () => {
      expect(formatCurrency(123456)).toBe('$123,456');
    });

    it('formats numbers with 2 decimals when specified', () => {
      expect(formatCurrency(1234.56, { maximumFractionDigits: 2 })).toBe('$1,234.56');
    });
  });
});
