import { afterEach, describe, expect, it, mock } from 'bun:test';
import { getSettingsCenterData } from '@/features/settings-center/settings.server';
import { settingsCenterService } from '@/features/settings-center/service';
import { toPayoutWallet } from '@/features/settings-center/mappers';
import { IncomeKind, LedgerCategory, LedgerEntryType } from '@/features/settings-center/types';
import { categoryOfEntryType } from '@/features/settings-center/mappers';
import { ViewPersona } from '@/lib/view-persona';

const TENANT = 't-1';
const USER = 'u-1';

function respondWith(body: unknown, status = 200) {
  globalThis.fetch = mock(
    async () =>
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' }
      })
  ) as unknown as typeof fetch;
}

describe('settings-center getSettingsCenterData', () => {
  it('uses commission income for agent personas', async () => {
    const data = await getSettingsCenterData(ViewPersona.F0);
    expect(data).toEqual({
      incomeKind: IncomeKind.COMMISSION,
      ledger: [],
      payoutWallet: null,
      payoutWalletError: null
    });
  });

  it('uses rebate income for trader personas', async () => {
    for (const persona of [ViewPersona.F2, ViewPersona.F2_UNLINKED]) {
      const data = await getSettingsCenterData(persona);
      expect(data.incomeKind).toBe(IncomeKind.REBATE);
    }
  });
});

describe('settings-center payout wallet mapping', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
  });

  it('prefers the default wallet and marks ACTIVE status as verified', async () => {
    respondWith({
      data: [
        { wallet_address: '0xaaa', status: 'PENDING' },
        { wallet_address: '0xbbb', is_default: true, status: 'ACTIVE' }
      ]
    });
    expect(await settingsCenterService.getPayoutWallet(TENANT, USER)).toEqual({
      address: '0xbbb',
      verified: true
    });
  });

  it('reads the legacy address key but ignores a bare verified flag without ACTIVE status', async () => {
    respondWith([{ address: '0xccc', status: 'PENDING_OTP', verified: true }]);
    expect(await settingsCenterService.getPayoutWallet(TENANT, USER)).toEqual({
      address: '0xccc',
      verified: false
    });
  });

  it('returns null for an empty list and rejects a failed request', async () => {
    respondWith([]);
    expect(await settingsCenterService.getPayoutWallet(TENANT, USER)).toBeNull();
    respondWith({ message: 'boom' }, 500);
    await expect(settingsCenterService.getPayoutWallet(TENANT, USER)).rejects.toThrow();
  });

  it('marks wallets without ACTIVE status or verified flag as unverified', () => {
    expect(toPayoutWallet([{ wallet_address: '0xddd', status: 'PENDING' }])?.verified).toBe(false);
  });
});

describe('ledger categories', () => {
  it('buckets income separately from everything else', () => {
    expect(categoryOfEntryType(LedgerEntryType.INCOME)).toBe(LedgerCategory.INCOME);
    expect(categoryOfEntryType(LedgerEntryType.CLAWBACK)).toBe(LedgerCategory.PAYOUT);
    expect(categoryOfEntryType(LedgerEntryType.WITHDRAW_HOLD)).toBe(LedgerCategory.PAYOUT);
  });
});
