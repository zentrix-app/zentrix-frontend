import { describe, expect, it } from 'bun:test';
import { ApiError } from '@/lib/services/base.service';
import { MAX_WITHDRAW_AMOUNT, WITHDRAW_CONFIG } from '@/features/wallet-center/constants';
import { formatInputAmount, maxWithdrawable, parseAmount } from '@/features/wallet-center/format';
import {
  WithdrawAmountErrorEnum,
  withdrawAmountError,
  withdrawalSchema
} from '@/features/wallet-center/schema';
import {
  WithdrawRequestErrorEnum,
  mapRefundReason,
  mapWithdrawRequestError
} from '@/features/wallet-center/withdraw-errors';
import { toWithdrawalRecord } from '@/features/wallet-center/withdraw-logic';
import {
  WithdrawalDtoStatusEnum,
  WithdrawalRefundReasonEnum,
  type WithdrawalRecordDto
} from '@/features/wallet-center/types';

const DAILY_LIMIT_REASON = 'daily payout limit reached, please retry after 00:00 UTC';

describe('Per-withdrawal limit and precision', () => {
  it('uses a 1000 USDT per-withdrawal cap', () => {
    expect(MAX_WITHDRAW_AMOUNT).toBe(1000);
    expect(WITHDRAW_CONFIG.maxAmount).toBe(MAX_WITHDRAW_AMOUNT);
  });

  it('withdrawalSchema rejects amounts above the cap or with more than 6 decimals', () => {
    const ok = (amount: number) => withdrawalSchema.safeParse({ amount, payoutWalletId: 'pw' });
    expect(ok(1000).success).toBe(true);
    expect(ok(10.123456).success).toBe(true);
    expect(ok(1000.01).success).toBe(false);
    expect(ok(10.1234567).success).toBe(false);
  });

  it('withdrawAmountError reports the first broken rule for raw input', () => {
    const limits = { min: 10, max: 1000, available: 5000 };
    expect(withdrawAmountError('', limits)).toBe(WithdrawAmountErrorEnum.EMPTY);
    expect(withdrawAmountError('0', limits)).toBe(WithdrawAmountErrorEnum.EMPTY);
    expect(withdrawAmountError('12.1234567', limits)).toBe(WithdrawAmountErrorEnum.PRECISION);
    expect(withdrawAmountError('5', limits)).toBe(WithdrawAmountErrorEnum.MIN);
    expect(withdrawAmountError('1,000.000001', limits)).toBe(WithdrawAmountErrorEnum.LIMIT);
    expect(withdrawAmountError('1,000.000000', limits)).toBeNull();
    expect(withdrawAmountError('12.123456', limits)).toBeNull();
  });

  it('reports the available balance when it is tighter than the cap', () => {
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

  it('maxWithdrawable caps the Max button at min(available, limit), floored to 6 dp', () => {
    expect(maxWithdrawable(5000, 1000)).toBe(1000);
    expect(maxWithdrawable(250.5, 1000)).toBe(250.5);
    expect(maxWithdrawable(12.3456789, 1000)).toBe(12.345678);
    expect(maxWithdrawable(-5, 1000)).toBe(0);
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

  it('maps the daily payout limit refund reason', () => {
    expect(mapRefundReason(DAILY_LIMIT_REASON)).toBe(WithdrawalRefundReasonEnum.DAILY_LIMIT);
    expect(mapRefundReason('gas spike')).toBeNull();
    expect(mapRefundReason(undefined)).toBeNull();
  });

  it('history rows carry the refund reason only for failed withdrawals', () => {
    const dto = (status: WithdrawalDtoStatusEnum): WithdrawalRecordDto => ({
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
    expect(toWithdrawalRecord(dto(WithdrawalDtoStatusEnum.FAILED), 0).refundReason).toBe(
      WithdrawalRefundReasonEnum.DAILY_LIMIT
    );
    expect(
      toWithdrawalRecord(dto(WithdrawalDtoStatusEnum.PENDING), 0).refundReason
    ).toBeUndefined();
  });
});
