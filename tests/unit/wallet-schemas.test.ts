import { describe, expect, it } from 'bun:test';
import { payoutWalletSchema, withdrawalSchema } from '@/features/wallet-center/schemas';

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

  describe('withdrawalSchema', () => {
    it('accepts valid withdrawal amount >= 10', () => {
      const valid = {
        amount: 50.0,
        payoutWalletId: 'pw-001'
      };
      const res = withdrawalSchema.safeParse(valid);
      expect(res.success).toBe(true);
    });

    it('rejects withdrawal amount < 10', () => {
      const invalid = {
        amount: 5.0,
        payoutWalletId: 'pw-001'
      };
      const res = withdrawalSchema.safeParse(invalid);
      expect(res.success).toBe(false);
    });

    it('rejects missing payoutWalletId', () => {
      const invalid = {
        amount: 100.0,
        payoutWalletId: ''
      };
      const res = withdrawalSchema.safeParse(invalid);
      expect(res.success).toBe(false);
    });
  });
});
