import { describe, expect, it } from 'bun:test';
import { payoutWalletSchema } from '@/features/wallet-center/schema';

describe('Wallet Schemas Validation', () => {
  describe('payoutWalletSchema', () => {
    it('accepts valid 40-char hex EVM address', () => {
      const valid = {
        address: '0x71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
        isDefault: true
      };
      const res = payoutWalletSchema.safeParse(valid);
      expect(res.success).toBe(true);
    });

    it('rejects address without 0x prefix', () => {
      const invalid = {
        address: '71C8F69c6B1512AFEF75583b28A3bAF8a9D68971',
        isDefault: false
      };
      const res = payoutWalletSchema.safeParse(invalid);
      expect(res.success).toBe(false);
    });

    it('rejects address with invalid length', () => {
      const invalid = {
        address: '0x1234',
        isDefault: false
      };
      const res = payoutWalletSchema.safeParse(invalid);
      expect(res.success).toBe(false);
    });

    it('rejects empty address', () => {
      const invalid = {
        address: '',
        isDefault: false
      };
      const res = payoutWalletSchema.safeParse(invalid);
      expect(res.success).toBe(false);
    });
  });
});
