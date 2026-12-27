import { describe, expect, it } from 'bun:test';
import {
  computeWithdrawLock,
  mergePayoutStatuses,
  toPayoutWallet,
  toWalletBalances,
  toWithdrawalHistory
} from '@/features/wallet-center/mappers';
import { toRunningWithdrawals } from '@/features/wallet-center/running-withdrawals';
import { PayoutStatus, type PayoutDetailDto } from '@/features/payout/types';
import {
  ChainType,
  PayoutWalletStatus,
  WithdrawLock,
  WithdrawalDtoStatus,
  WithdrawalOutcome,
  WithdrawalStatus,
  WithdrawalStepKey,
  WithdrawalStepState,
  type PayoutWalletDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';
import { walletService } from '@/features/wallet-center/service';
import { normalizeAutoWithdrawConfig } from '@/features/wallet-center/normalizers';
import { isUnsupportedEndpointError } from '@/features/wallet-center/queries';
import { ApiError } from '@/lib/services/base.service';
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
    status: PayoutWalletStatus.ACTIVE,
    isDefault: false,
    verified: true,
    createdAt: CREATED_AT,
    ...overrides
  };
}

describe('wallet-center mappers', () => {
  it('toWalletBalances defaults to zero without data', () => {
    expect(toWalletBalances(undefined)).toEqual({
      available: 0,
      held: 0,
      processing: 0,
      withdrawn: 0
    });
  });

  it('toPayoutWallet prefers the default ACTIVE wallet and ignores unverified ones', () => {
    const picked = toPayoutWallet([wallet({ id: 'a' }), wallet({ id: 'b', isDefault: true })]);
    expect(picked).toEqual({ id: 'b', address: '0x1', verified: true });
    const pending = wallet({ id: 'a', status: PayoutWalletStatus.PENDING_OTP, verified: false });
    expect(toPayoutWallet([pending])).toBeNull();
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
      WithdrawalStatus.FAILED_BEFORE_SEND,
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
    expect(row.code).toBe('—');
  });

  it('toRunningWithdrawals returns null when nothing is pending', () => {
    expect(toRunningWithdrawals([withdrawal()])).toEqual([]);
    expect(toRunningWithdrawals(undefined)).toEqual([]);
  });

  it('toRunningWithdrawals models a requested withdrawal awaiting broadcast', () => {
    const [running] = toRunningWithdrawals([
      withdrawal(),
      withdrawal({ status: WithdrawalDtoStatus.REQUESTED })
    ]);
    expect(running?.confirmations).toBeUndefined();
    expect(running?.steps.map((s) => [s.key, s.state])).toEqual([
      [WithdrawalStepKey.CREATED, WithdrawalStepState.DONE],
      [WithdrawalStepKey.BROADCAST, WithdrawalStepState.ACTIVE],
      [WithdrawalStepKey.CONFIRMING, WithdrawalStepState.PENDING],
      [WithdrawalStepKey.COMPLETED, WithdrawalStepState.PENDING]
    ]);
  });

  it('toRunningWithdrawals models a broadcast withdrawal awaiting confirmations', () => {
    const [running] = toRunningWithdrawals([
      withdrawal({ status: WithdrawalDtoStatus.BROADCAST, txHash: TX_HASH })
    ]);
    expect(running?.confirmations).toBeUndefined();
    expect(running?.steps[1]).toEqual({
      key: WithdrawalStepKey.BROADCAST,
      state: WithdrawalStepState.DONE,
      txHash: TX_HASH
    });
    expect(running?.steps[2].state).toBe(WithdrawalStepState.ACTIVE);
  });

  it.each([WithdrawalDtoStatus.PENDING, WithdrawalDtoStatus.NEEDS_REVIEW])(
    'toRunningWithdrawals treats %s as in-flight',
    (status) => {
      expect(toRunningWithdrawals([withdrawal({ status })])).toHaveLength(1);
    }
  );

  const { DONE, ACTIVE, PENDING, FAILED } = WithdrawalStepState;
  const { CREATED, APPROVAL, BROADCAST, CONFIRMING, COMPLETED, REFUND } = WithdrawalStepKey;
  const APPROVED_AT = '2026-03-04T09:00:00Z';
  const track = (overrides: Partial<WithdrawalRecordDto>) => {
    const row = withdrawal(overrides);
    const [card] = toRunningWithdrawals([row], new Set([row.id]));
    return { outcome: card.outcome, steps: card.steps.map((s) => [s.key, s.state]) };
  };

  it('waits on the approval step before anything is sent', () => {
    expect(track({ status: WithdrawalDtoStatus.PENDING_APPROVAL }).steps).toEqual([
      [CREATED, DONE],
      [APPROVAL, ACTIVE],
      [BROADCAST, PENDING],
      [CONFIRMING, PENDING],
      [COMPLETED, PENDING]
    ]);
    const approved = track({ status: WithdrawalDtoStatus.PENDING, approvedAt: APPROVED_AT });
    expect(approved.steps.slice(1, 3)).toEqual([
      [APPROVAL, DONE],
      [BROADCAST, ACTIVE]
    ]);
  });

  it('has one active step for a review that starts before the payout is sent', () => {
    const { steps } = track({ status: WithdrawalDtoStatus.NEEDS_REVIEW });
    expect(steps.filter(([, state]) => state === ACTIVE)).toEqual([[BROADCAST, ACTIVE]]);
  });

  it('keeps a tracked withdrawal listed with how it ended', () => {
    expect(track({ status: WithdrawalDtoStatus.CONFIRMED, txHash: TX_HASH })).toEqual({
      outcome: WithdrawalOutcome.COMPLETED,
      steps: [
        [CREATED, DONE],
        [BROADCAST, DONE],
        [CONFIRMING, DONE],
        [COMPLETED, DONE]
      ]
    });
    expect(track({ status: WithdrawalDtoStatus.FAILED })).toEqual({
      outcome: WithdrawalOutcome.REFUNDED,
      steps: [
        [CREATED, DONE],
        [BROADCAST, FAILED],
        [REFUND, DONE]
      ]
    });
    expect(track({ status: WithdrawalDtoStatus.FAILED, txHash: TX_HASH }).steps).toEqual([
      [CREATED, DONE],
      [BROADCAST, DONE],
      [CONFIRMING, FAILED],
      [REFUND, DONE]
    ]);
    const canceled = { status: WithdrawalDtoStatus.FAILED, failureReason: 'canceled_by_member' };
    expect(track(canceled)).toEqual({
      outcome: WithdrawalOutcome.CANCELED,
      steps: [
        [CREATED, DONE],
        [REFUND, DONE]
      ]
    });
  });

  it('says refunded only after wallet-svc has booked the refund', () => {
    const row = withdrawal({ status: WithdrawalDtoStatus.PENDING });
    const payout = {
      withdrawalId: row.id,
      status: PayoutStatus.FAILED,
      errorReason: 'daily payout limit reached'
    } as PayoutDetailDto;
    const live = mergePayoutStatuses([row], [payout]) ?? [];
    expect(track(live[0]).outcome).toBe(WithdrawalOutcome.REFUNDING);
    expect(track(live[0]).steps.at(-1)).toEqual([REFUND, ACTIVE]);
    const [refunding] = toWithdrawalHistory(live);
    expect(refunding.status).toBe(WithdrawalStatus.REFUNDING);
    expect(refunding.refundReason).toBeUndefined();

    const booked = { ...row, status: WithdrawalDtoStatus.FAILED };
    const [settled] = mergePayoutStatuses([booked], [payout]) ?? [];
    expect(track(settled).outcome).toBe(WithdrawalOutcome.REFUNDED);
  });

  it('computeWithdrawLock resolves locks in priority order', () => {
    const active = [wallet({ isDefault: true })];
    const base = {
      loadFailed: false,
      available: 10,
      wallets: active,
      payoutWallet: toPayoutWallet(active),
      agentLinked: true
    };
    expect(computeWithdrawLock({ ...base, loadFailed: true })).toBe(WithdrawLock.LOAD_FAILED);
    expect(computeWithdrawLock({ ...base, available: -1 })).toBe(WithdrawLock.NEGATIVE);
    expect(computeWithdrawLock(base)).toBeNull();
    const none = { ...base, wallets: [], payoutWallet: null };
    expect(computeWithdrawLock(none)).toBe(WithdrawLock.NO_WALLET);
    expect(computeWithdrawLock({ ...none, agentLinked: false })).toBe(WithdrawLock.UNLINKED);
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
      const attempt = walletService.createWithdrawal({
        tenantId: 't',
        tenantUserId: 'u',
        amount: 1,
        payoutWalletId: 'pw',
        idempotencyKey: 'wd-key'
      });
      await expect(attempt).rejects.toBeInstanceOf(ResponseSchemaError);
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});

describe('auto-withdraw config normalization and endpoint guard', () => {
  it('normalizes snake_case payloads and falls back to 100 USDT threshold', () => {
    expect(
      normalizeAutoWithdrawConfig({
        is_enabled: true,
        min_threshold: '100',
        user_wallet_id: 'pw-1'
      })
    ).toEqual({
      enabled: true,
      threshold: 100,
      payoutWalletId: 'pw-1',
      updatedAt: undefined,
      available: true,
      lastError: undefined
    });

    expect(normalizeAutoWithdrawConfig({})).toEqual({
      enabled: false,
      threshold: 100,
      payoutWalletId: undefined,
      updatedAt: undefined,
      available: true,
      lastError: undefined
    });
  });

  it('recognizes 404/405/501 ApiErrors as unsupported backend endpoints', () => {
    expect(
      isUnsupportedEndpointError(new ApiError({ statusCode: 404, message: 'Not Found' }))
    ).toBe(true);
    expect(isUnsupportedEndpointError(new ApiError({ statusCode: 501, message: 'Not Impl' }))).toBe(
      true
    );
    expect(isUnsupportedEndpointError(new ApiError({ statusCode: 500, message: 'Boom' }))).toBe(
      false
    );
    expect(isUnsupportedEndpointError(new Error('network'))).toBe(false);
  });
});
