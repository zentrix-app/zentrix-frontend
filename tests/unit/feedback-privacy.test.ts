import { describe, expect, it } from 'bun:test';
import { createCopyMatcher } from '@/features/feedback/copy-matcher';
import { toReportedPath } from '@/features/feedback/page-location';

const match = createCopyMatcher({
  wallet: { title: 'Withdrawal history', send: 'Send', remove: 'Remove wallet {address}' },
  common: { send: 'Send' },
  card: { bare: '{name}', short: '{a} - {b}', count: '{count, plural, other {# trades}}' }
});

describe('text reported for a picked element', () => {
  it('keeps app copy with every key that defines it', () => {
    expect(match('  Withdrawal \n history ')).toEqual({
      text: 'Withdrawal history',
      key: 'wallet.title'
    });
    expect(match('Send')?.key).toBe('wallet.send, common.send');
  });

  it('reports the template instead of the value inside it', () => {
    expect(match('Remove wallet 0x12…ab')).toEqual({
      text: 'Remove wallet {address}',
      key: 'wallet.remove'
    });
  });

  it('drops names, amounts and other page data', () => {
    for (const text of ['Nguyen Van A', '1,250.00 USDT', 'A - B', '3 trades', '', null]) {
      expect(match(text)).toBeUndefined();
    }
  });
});

describe('reported page path', () => {
  it('keeps paging and filter kinds but no search text, ids or accounts', () => {
    expect(
      toReportedPath('/dashboard/trades', '?page=2&type=CLAWBACK&q=lan&traderId=u-1&account=881')
    ).toBe('/dashboard/trades?page=2&type=CLAWBACK');
    expect(toReportedPath('/dashboard/trades', '?type=a%20b%40c')).toBe('/dashboard/trades');
  });
});
