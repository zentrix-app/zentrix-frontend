import { describe, expect, it } from 'bun:test';
import { ApiError } from '@/lib/services/base.service';
import { WITHDRAW_CONFIG } from '@/features/wallet-center/constants';
import {
  formatInputAmount,
  maxWithdrawable,
  parseAmount,
  presetAmount
} from '@/features/wallet-center/format';
import {
  WithdrawAmountErrorEnum,
  withdrawAmountError,
  withdrawalSchema
} from '@/features/wallet-center/schema';
import {
  WithdrawRequestErrorEnum,
  describeRefund,
  isWithdrawOutcomeUnknown,
  mapWithdrawRequestError
} from '@/features/wallet-center/withdraw-errors';
import { toWithdrawalRecord } from '@/features/wallet-center/mappers';
import {
  WithdrawalDtoStatus,
  WithdrawalRefundReason,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';

const DAILY_LIMIT_REASON = 'daily payout limit reached, please retry after 00:00 UTC';

describe('Per-withdrawal limit and precision', () => {
  it('has no artificial per-withdrawal cap in WITHDRAW_CONFIG', () => {
    expect('maxAmount' in WITHDRAW_CONFIG).toBe(false);
  });

  it('withdrawalSchema allows large amounts and rejects more than 6 decimals', () => {
    const ok = (amount: number) => withdrawalSchema.safeParse({ amount, payoutWalletId: 'pw' });
    expect(ok(1000).success).toBe(true);
    expect(ok(4820).success).toBe(true);
    expect(ok(10.123456).success).toBe(true);
    expect(ok(10.1234567).success).toBe(false);
  });

  it('withdrawAmountError checks available when uncapped and enforces cap when provided', () => {
    const uncapped = { min: 10, available: 5000 };
    expect(withdrawAmountError('', uncapped)).toBe(WithdrawAmountErrorEnum.EMPTY);
    expect(withdrawAmountError('0', uncapped)).toBe(WithdrawAmountErrorEnum.EMPTY);
    expect(withdrawAmountError('12.1234567', uncapped)).toBe(WithdrawAmountErrorEnum.PRECISION);
    expect(withdrawAmountError('5', uncapped)).toBe(WithdrawAmountErrorEnum.MIN);
    expect(withdrawAmountError('4,820.00', uncapped)).toBeNull();
    expect(withdrawAmountError('5,000.01', uncapped)).toBe(WithdrawAmountErrorEnum.AVAILABLE);

    const capped = { min: 10, max: 1000, available: 5000 };
    expect(withdrawAmountError('1,000.000001', capped)).toBe(WithdrawAmountErrorEnum.LIMIT);
    expect(withdrawAmountError('1,000.000000', capped)).toBeNull();
  });

  it('reports the available balance when it is tighter than an explicit cap', () => {
    const limits = { min: 10, max: 1000, available: 300 };
    expect(withdrawAmountError('500', limits)).toBe(WithdrawAmountErrorEnum.AVAILABLE);
    expect(withdrawAmountError('300', limits)).toBeNull();
  });
});

describe('Amount helpers', () => {
  it('parseAmount keeps the typed precision instead of rounding to cents', () => {
    expect(parseAmount('1,000.123456')).toBe(1000.123456);
    expect(parseAmount('10.5')).toBe(10.5);
    expect(Number.isNaN(parseAmount('abc'))).toBe(true);
  });

  it('maxWithdrawable uses full available when uncapped, or min(available, cap) when capped', () => {
    expect(maxWithdrawable(4820)).toBe(4820);
    expect(maxWithdrawable(5000, 1000)).toBe(1000);
    expect(maxWithdrawable(250.5, 1000)).toBe(250.5);
    expect(maxWithdrawable(12.3456789)).toBe(12.345678);
    expect(maxWithdrawable(-5)).toBe(0);
  });

  it('presetAmount scales cleanly with maxWithdrawable so 25% < 50% < 75% <= Max', () => {
    const max = maxWithdrawable(4820);
    expect(presetAmount(max, 25)).toBe(1205);
    expect(presetAmount(max, 50)).toBe(2410);
    expect(presetAmount(max, 75)).toBe(3615);
    expect(max).toBe(4820);
  });

  it('formatInputAmount shows 2 to 6 decimals without rounding up', () => {
    expect(formatInputAmount(1000)).toBe('1,000.00');
    expect(formatInputAmount(12.345678)).toBe('12.345678');
    expect(formatInputAmount(10.5)).toBe('10.50');
  });
});

describe('Backend withdrawal messages', () => {
  it('maps the per-withdrawal limit rejection with its configured value', () => {
    const err = new ApiError({
      statusCode: 400,
      message: 'withdrawal amount exceeds the per-withdrawal limit of 1500 USDT'
    });
    expect(mapWithdrawRequestError(err)).toEqual({
      code: WithdrawRequestErrorEnum.LIMIT,
      key: 'errorLimit',
      values: { max: '1500' }
    });
  });

  it('maps the precision rejection', () => {
    const err = new Error('withdrawal amount must have at most 6 decimal places');
    expect(mapWithdrawRequestError(err)?.code).toBe(WithdrawRequestErrorEnum.PRECISION);
    expect(mapWithdrawRequestError(new Error('boom'))).toBeNull();
  });

  it.each([
    [DAILY_LIMIT_REASON, WithdrawalRefundReason.DAILY_LIMIT],
    [
      'the payout stayed queued for 72 hours without being sent',
      WithdrawalRefundReason.QUEUE_TIMEOUT
    ],
    ['the destination address is on a sanctions list', WithdrawalRefundReason.ADDRESS_REFUSED],
    [
      'withdrawal amount exceeds the per-payout limit (100.000000 USDT)',
      WithdrawalRefundReason.ABOVE_MAX
    ]
  ])('translates the payout-svc reason %j', (text, refundReason) => {
    expect(describeRefund(text)).toEqual({ refundReason });
  });

  it('shows the text an admin typed, and nothing for a canceled withdrawal', () => {
    expect(describeRefund('Sai thông tin')).toEqual({ refundNote: 'Sai thông tin' });
    expect(describeRefund('canceled_by_member')).toEqual({});
    expect(describeRefund(undefined)).toEqual({});
  });

  it.each([
    ['kyc_required', WithdrawRequestErrorEnum.KYC_REQUIRED],
    ['payout_wallet_cooling_down', WithdrawRequestErrorEnum.COOLING_DOWN],
    ['withdrawal_state_changed', WithdrawRequestErrorEnum.STATE_CHANGED]
  ])('maps the refusal code %s whatever its text says', (code, expected) => {
    const err = new ApiError({ statusCode: 422, message: 'x', code });
    expect(mapWithdrawRequestError(err)?.code).toBe(expected);
  });

  it('history rows carry the refund reason only for failed withdrawals', () => {
    const dto = (status: WithdrawalDtoStatus): WithdrawalRecordDto => ({
      id: 'wd-1',
      tenantId: 't',
      userId: 'u',
      payoutWalletId: 'pw',
      amount: 20,
      fee: 0.2,
      netAmount: 19.8,
      currency: 'USDT',
      status,
      failureReason: DAILY_LIMIT_REASON,
      createdAt: '2026-11-01T00:00:00Z'
    });
    expect(toWithdrawalRecord(dto(WithdrawalDtoStatus.FAILED), 0).refundReason).toBe(
      WithdrawalRefundReason.DAILY_LIMIT
    );
    expect(toWithdrawalRecord(dto(WithdrawalDtoStatus.PENDING), 0).refundReason).toBeUndefined();
  });
});

describe('isWithdrawOutcomeUnknown', () => {
  it('is unknown after a lost answer or a server error, but not after a refusal', () => {
    const withStatus = (statusCode: number) => new ApiError({ message: 'x', statusCode });
    expect(isWithdrawOutcomeUnknown(new TypeError('Failed to fetch'))).toBe(true);
    expect(isWithdrawOutcomeUnknown(withStatus(504))).toBe(true);
    expect(isWithdrawOutcomeUnknown(withStatus(400))).toBe(false);
    expect(isWithdrawOutcomeUnknown(withStatus(429))).toBe(false);
  });
});
