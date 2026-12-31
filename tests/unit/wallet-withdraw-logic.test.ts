import { describe, expect, it } from 'bun:test';
import {
  computeWithdrawLock,
  mapWithdrawalStatus,
  toPayoutWallet as selectPayoutWallet,
  toWithdrawalRecord
} from '@/features/wallet-center/mappers';
import {
  findRunningWithdrawals,
  toRunningWithdrawals
} from '@/features/wallet-center/running-withdrawals';
import {
  ChainType,
  PayoutWalletStatus,
  WithdrawLock,
  WithdrawalDtoStatus,
  WithdrawalStatus,
  WithdrawalStepState,
  type PayoutWalletDto,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';

function wallet(id: string, status: PayoutWalletStatus, isDefault = false): PayoutWalletDto {
  return {
    id,
    userId: 'tu-1',
    chainType: ChainType.EVM,
    address: `0x${id.padStart(40, '0')}`,
    status,
    isDefault,
    verified: status === PayoutWalletStatus.ACTIVE,
    createdAt: '2026-11-01T00:00:00Z'
  };
}

function withdrawal(
  status: WithdrawalDtoStatus,
  extra: Partial<WithdrawalRecordDto> = {}
): WithdrawalRecordDto {
  return {
    id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    tenantId: 't-1',
    userId: 'tu-1',
    payoutWalletId: 'pw-1',
    amount: 500,
    fee: 0.2,
    netAmount: 499.8,
    currency: 'USD',
    status,
    createdAt: '2026-11-01T08:30:00Z',
    ...extra
  };
}

const baseLock = { loadFailed: false, available: 100, agentLinked: true };

describe('selectPayoutWallet', () => {
  it('returns null when there is no ACTIVE wallet', () => {
    expect(selectPayoutWallet(undefined)).toBeNull();
    expect(selectPayoutWallet([wallet('1', PayoutWalletStatus.PENDING_OTP, true)])).toBeNull();
  });

  it('skips a PENDING_OTP default and picks the ACTIVE one', () => {
    const picked = selectPayoutWallet([
      wallet('1', PayoutWalletStatus.PENDING_OTP, true),
      wallet('2', PayoutWalletStatus.ACTIVE)
    ]);
    expect(picked?.id).toBe('2');
    expect(picked?.verified).toBe(true);
  });

  it('prefers the ACTIVE default over other ACTIVE wallets', () => {
    const picked = selectPayoutWallet([
      wallet('1', PayoutWalletStatus.ACTIVE),
      wallet('2', PayoutWalletStatus.ACTIVE, true)
    ]);
    expect(picked?.id).toBe('2');
  });
});

describe('computeWithdrawLock', () => {
  const active = [wallet('1', PayoutWalletStatus.ACTIVE, true)];

  it('unlocks only with an ACTIVE wallet and a non-negative balance', () => {
    expect(
      computeWithdrawLock({
        ...baseLock,
        wallets: active,
        payoutWallet: selectPayoutWallet(active)
      })
    ).toBeNull();
  });

  it('locks with loadFailed when balances or wallets failed to load', () => {
    expect(
      computeWithdrawLock({
        ...baseLock,
        loadFailed: true,
        wallets: active,
        payoutWallet: selectPayoutWallet(active)
      })
    ).toBe(WithdrawLock.LOAD_FAILED);
  });

  it('locks a negative balance even with an ACTIVE wallet', () => {
    expect(
      computeWithdrawLock({
        ...baseLock,
        available: -5,
        wallets: active,
        payoutWallet: selectPayoutWallet(active)
      })
    ).toBe(WithdrawLock.NEGATIVE);
  });

  it('locks as unverified when the only wallet is PENDING_OTP', () => {
    const pending = [wallet('1', PayoutWalletStatus.PENDING_OTP, true)];
    expect(
      computeWithdrawLock({
        ...baseLock,
        wallets: pending,
        payoutWallet: selectPayoutWallet(pending)
      })
    ).toBe(WithdrawLock.UNVERIFIED);
  });

  it('locks as noWallet / unlinked when there is no wallet at all', () => {
    expect(computeWithdrawLock({ ...baseLock, wallets: [], payoutWallet: null })).toBe(
      WithdrawLock.NO_WALLET
    );
    expect(
      computeWithdrawLock({ ...baseLock, agentLinked: false, wallets: [], payoutWallet: null })
    ).toBe(WithdrawLock.UNLINKED);
  });
});

describe('withdrawal status mapping', () => {
  it('maps every backend status', () => {
    expect(mapWithdrawalStatus(withdrawal(WithdrawalDtoStatus.PENDING))).toBe(
      WithdrawalStatus.CONFIRMING
    );
    expect(mapWithdrawalStatus(withdrawal(WithdrawalDtoStatus.BROADCAST))).toBe(
      WithdrawalStatus.CONFIRMING
    );
    expect(mapWithdrawalStatus(withdrawal(WithdrawalDtoStatus.NEEDS_REVIEW))).toBe(
      WithdrawalStatus.UNDER_REVIEW
    );
    expect(mapWithdrawalStatus(withdrawal(WithdrawalDtoStatus.CONFIRMED))).toBe(
      WithdrawalStatus.SUCCESS
    );
    expect(mapWithdrawalStatus(withdrawal(WithdrawalDtoStatus.FAILED))).toBe(
      WithdrawalStatus.FAILED_BEFORE_SEND
    );
    expect(mapWithdrawalStatus(withdrawal(WithdrawalDtoStatus.FAILED, { txHash: '0xabc' }))).toBe(
      WithdrawalStatus.FAILED_REFUNDED
    );
  });

  it('never shows an unknown status as settled', () => {
    const odd = withdrawal('SOMETHING_NEW' as unknown as WithdrawalDtoStatus);
    expect(mapWithdrawalStatus(odd)).toBe(WithdrawalStatus.CONFIRMING);
  });

  it('builds a history row with a short code', () => {
    const row = toWithdrawalRecord(
      withdrawal(WithdrawalDtoStatus.CONFIRMED, { txHash: '0xabc' }),
      0
    );
    expect(row.code).toBe('#WD-C1F90AE7');
    expect(row.status).toBe(WithdrawalStatus.SUCCESS);
    expect(row.txHash).toBe('0xabc');
  });
});

describe('running withdrawal', () => {
  it('treats PENDING, BROADCAST and NEEDS_REVIEW as running', () => {
    for (const status of [
      WithdrawalDtoStatus.PENDING,
      WithdrawalDtoStatus.BROADCAST,
      WithdrawalDtoStatus.NEEDS_REVIEW
    ]) {
      expect(findRunningWithdrawals([withdrawal(status)])).toHaveLength(1);
    }
    expect(findRunningWithdrawals([withdrawal(WithdrawalDtoStatus.CONFIRMED)])).toEqual([]);
  });

  it('does not fabricate a confirmation count', () => {
    const [running] = toRunningWithdrawals([
      withdrawal(WithdrawalDtoStatus.BROADCAST, { txHash: '0x1' })
    ]);
    expect(running?.confirmations).toBeUndefined();
  });

  it('marks broadcast done and confirming active once sent', () => {
    const [running] = toRunningWithdrawals([
      withdrawal(WithdrawalDtoStatus.BROADCAST, { txHash: '0x1' })
    ]);
    expect(running?.underReview).toBe(false);
    expect(running?.steps.map((s) => s.state)).toEqual([
      WithdrawalStepState.DONE,
      WithdrawalStepState.DONE,
      WithdrawalStepState.ACTIVE,
      WithdrawalStepState.PENDING
    ]);
  });

  it('keeps broadcast active while PENDING without a tx hash', () => {
    const [running] = toRunningWithdrawals([withdrawal(WithdrawalDtoStatus.PENDING)]);
    expect(running?.steps[1].state).toBe(WithdrawalStepState.ACTIVE);
    expect(running?.steps[2].state).toBe(WithdrawalStepState.PENDING);
  });

  it('flags NEEDS_REVIEW and shows broadcast done when a tx hash exists', () => {
    const [running] = toRunningWithdrawals([
      withdrawal(WithdrawalDtoStatus.NEEDS_REVIEW, { txHash: '0x1' })
    ]);
    expect(running?.underReview).toBe(true);
    expect(running?.steps[1].state).toBe(WithdrawalStepState.DONE);
    expect(running?.steps[2].state).toBe(WithdrawalStepState.ACTIVE);
  });

  it('returns null without a running withdrawal', () => {
    expect(toRunningWithdrawals(undefined)).toEqual([]);
    expect(toRunningWithdrawals([withdrawal(WithdrawalDtoStatus.CONFIRMED)])).toEqual([]);
  });
});
