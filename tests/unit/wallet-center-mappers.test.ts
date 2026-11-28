import { describe, expect, it } from 'bun:test';
import {
  computeWithdrawLock,
  toPayoutWallet,
  toRunningWithdrawal,
  toWalletBalances,
  toWithdrawalHistory
} from '@/features/wallet-center/mappers';
import {
  ChainType,
  WithdrawLock,
  WithdrawalDtoStatus,
  WithdrawalStatus,
  WithdrawalStepKey,
  WithdrawalStepState,
  type PayoutWalletDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';
import { walletService } from '@/features/wallet-center/service';
import { ResponseSchemaError } from '@/lib/services/parse';

const CREATED_AT = '2026-03-04T08:09:00Z';
const TX_HASH = '0xabc123';

function withdrawal(overrides: Partial<WithdrawalRecordDto> = {}): WithdrawalRecordDto {
  return {
    id: '1111-2222-aabbccdd99',
    tenantId: 't',
    userId: 'u',
    payoutWalletId: 'pw',
    amount: 100,
    fee: 0.2,
    netAmount: 99.8,
    currency: 'USD',
    status: WithdrawalDtoStatus.CONFIRMED,
    createdAt: CREATED_AT,
    ...overrides
  };
}

function wallet(overrides: Partial<PayoutWalletDto> = {}): PayoutWalletDto {
  return {
    id: 'w',
    userId: 'u',
    chainType: ChainType.EVM,
    address: '0x1',
    isDefault: false,
    createdAt: CREATED_AT,
    ...overrides
  };
}

describe('wallet-center mappers', () => {
  it('toWalletBalances defaults to zero without data', () => {
    expect(toWalletBalances(undefined)).toEqual({ available: 0, processing: 0, withdrawn: 0 });
  });

  it('toPayoutWallet prefers the default wallet, then the first, and defaults verified to true', () => {
    const picked = toPayoutWallet([wallet({ id: 'a' }), wallet({ id: 'b', isDefault: true })]);
    expect(picked).toEqual({ id: 'b', address: '0x1', verified: true });
    expect(toPayoutWallet([wallet({ id: 'a', verified: false })])?.verified).toBe(false);
    expect(toPayoutWallet([])).toBeNull();
  });

  it('toWithdrawalHistory maps DTO statuses to display statuses', () => {
    const rows = toWithdrawalHistory([
      withdrawal({ status: WithdrawalDtoStatus.CONFIRMED, txHash: TX_HASH }),
      withdrawal({ id: 'x', status: WithdrawalDtoStatus.FAILED }),
      withdrawal({ id: 'y', status: WithdrawalDtoStatus.BROADCAST }),
      withdrawal({ id: 'z', status: undefined })
    ]);
    expect(rows.map((r) => r.status)).toEqual([
      WithdrawalStatus.SUCCESS,
      WithdrawalStatus.FAILED_REFUNDED,
      WithdrawalStatus.CONFIRMING,
      WithdrawalStatus.CONFIRMING
    ]);
    expect(rows[0]).toMatchObject({
      code: '#WD-BBCCDD99',
      amount: 100,
      received: 99.8,
      txHash: TX_HASH
    });
    expect(rows[1].txHash).toBeNull();
  });

  it('toWithdrawalHistory falls back to an indexed id when the id is empty', () => {
    const [row] = toWithdrawalHistory([withdrawal({ id: '' })]);
    expect(row.id).toBe('wd-0');
  });

  it('toRunningWithdrawal returns null when nothing is pending', () => {
    expect(toRunningWithdrawal([withdrawal()])).toBeNull();
    expect(toRunningWithdrawal(undefined)).toBeNull();
  });

  it('toRunningWithdrawal models a requested withdrawal awaiting broadcast', () => {
    const running = toRunningWithdrawal([
      withdrawal(),
      withdrawal({ status: WithdrawalDtoStatus.REQUESTED })
    ]);
    expect(running?.confirmations).toEqual({ done: 1, required: 15 });
    expect(running?.steps.map((s) => [s.key, s.state])).toEqual([
      [WithdrawalStepKey.CREATED, WithdrawalStepState.DONE],
      [WithdrawalStepKey.BROADCAST, WithdrawalStepState.ACTIVE],
      [WithdrawalStepKey.CONFIRMING, WithdrawalStepState.PENDING],
      [WithdrawalStepKey.COMPLETED, WithdrawalStepState.PENDING]
    ]);
  });

  it('toRunningWithdrawal models a broadcast withdrawal awaiting confirmations', () => {
    const running = toRunningWithdrawal([
      withdrawal({ status: WithdrawalDtoStatus.BROADCAST, txHash: TX_HASH })
    ]);
    expect(running?.confirmations).toEqual({ done: 6, required: 15 });
    expect(running?.steps[1]).toEqual({
      key: WithdrawalStepKey.BROADCAST,
      state: WithdrawalStepState.DONE,
      txHash: TX_HASH
    });
    expect(running?.steps[2].state).toBe(WithdrawalStepState.ACTIVE);
  });

  it.each([WithdrawalDtoStatus.PENDING, WithdrawalDtoStatus.NEEDS_REVIEW])(
    'toRunningWithdrawal treats %s as in-flight',
    (status) => {
      expect(toRunningWithdrawal([withdrawal({ status })])).not.toBeNull();
    }
  );

  it('computeWithdrawLock resolves locks in priority order', () => {
    const base = { available: 10, hasRunning: false, hasWallet: false, isAgentLinked: true };
    expect(computeWithdrawLock({ ...base, available: -1, hasWallet: true })).toBe(
      WithdrawLock.NEGATIVE
    );
    expect(computeWithdrawLock({ ...base, hasRunning: true })).toBeNull();
    expect(computeWithdrawLock(base)).toBe(WithdrawLock.NO_WALLET);
    expect(computeWithdrawLock({ ...base, isAgentLinked: false })).toBe(WithdrawLock.UNLINKED);
    expect(computeWithdrawLock({ ...base, hasWallet: true })).toBeNull();
  });
});

describe('wallet-center service response validation', () => {
  it('throws a typed schema error when createWithdrawal returns a malformed payload', async () => {
    const origFetch = globalThis.fetch;
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ status: 'REQUESTED' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })) as unknown as typeof fetch;
    try {
      const attempt = walletService.createWithdrawal({ amount: 1, payoutWalletId: 'pw' });
      await expect(attempt).rejects.toBeInstanceOf(ResponseSchemaError);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
