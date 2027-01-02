import { describe, expect, it } from 'bun:test';
import { bscTxUrl, formatWithdrawalCode } from '@/features/wallet-center/format';

it('links a payout to BSC testnet, where it was sent', () => {
  expect(bscTxUrl('0xab')).toBe('https://testnet.bscscan.com/tx/0xab');
});

describe('formatWithdrawalCode Helper', () => {
  it('handles UUIDs by taking distinguishing suffix to prevent collisions', () => {
    const id1 = '40000000-0000-0000-0000-000000000001';
    const id2 = '40000000-0000-0000-0000-000000000002';

    const code1 = formatWithdrawalCode(id1);
    const code2 = formatWithdrawalCode(id2);

    expect(code1).toBe('#WD-00000001');
    expect(code2).toBe('#WD-00000002');
    expect(code1).not.toBe(code2);
  });

  it('handles non-UUID strings safely', () => {
    expect(formatWithdrawalCode('wd12345678')).toBe('#WD-12345678');
    expect(formatWithdrawalCode('short')).toBe('#WD-SHORT');
  });

  it('returns default fallback when id is empty', () => {
    expect(formatWithdrawalCode('')).toBe('#WD-00000000');
  });
});
