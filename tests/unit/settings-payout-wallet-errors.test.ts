import { describe, expect, it } from 'bun:test';
import { ApiError } from '@/lib/services/base.service';
import {
  CODE_DEAD_ERRORS,
  PayoutWalletErrorCode,
  toPayoutWalletErrorCode
} from '@/features/settings-center/payout-wallet-errors';

function backendError(message: string): ApiError {
  return new ApiError({ message, statusCode: 400 });
}

describe('toPayoutWalletErrorCode', () => {
  it('maps wallet-svc OTP errors', () => {
    expect(toPayoutWalletErrorCode(backendError('Mã OTP không chính xác'))).toBe(
      PayoutWalletErrorCode.WRONG_CODE
    );
    expect(toPayoutWalletErrorCode(backendError('Mã đã hết hạn, bấm để nhận mã mới'))).toBe(
      PayoutWalletErrorCode.EXPIRED
    );
    expect(
      toPayoutWalletErrorCode(backendError('OTP bị hủy do nhập sai quá 5 lần, phải xin mã mới'))
    ).toBe(PayoutWalletErrorCode.ATTEMPTS_EXCEEDED);
    expect(
      toPayoutWalletErrorCode(backendError('no active OTP found, please request a new OTP'))
    ).toBe(PayoutWalletErrorCode.NO_ACTIVE_CODE);
  });

  it('maps wallet-svc registration errors', () => {
    expect(
      toPayoutWalletErrorCode(
        backendError('invalid EVM wallet address: must be 42 characters starting with 0x')
      )
    ).toBe(PayoutWalletErrorCode.INVALID_ADDRESS);
    expect(toPayoutWalletErrorCode(backendError('email is not verified, cannot send OTP'))).toBe(
      PayoutWalletErrorCode.EMAIL_NOT_VERIFIED
    );
  });

  it('falls back to unknown for anything else', () => {
    expect(toPayoutWalletErrorCode(backendError('boom'))).toBe(PayoutWalletErrorCode.UNKNOWN);
    expect(toPayoutWalletErrorCode('not an error')).toBe(PayoutWalletErrorCode.UNKNOWN);
  });

  it('requires a new code only after expiry or cancellation', () => {
    expect(CODE_DEAD_ERRORS.has(PayoutWalletErrorCode.EXPIRED)).toBe(true);
    expect(CODE_DEAD_ERRORS.has(PayoutWalletErrorCode.ATTEMPTS_EXCEEDED)).toBe(true);
    expect(CODE_DEAD_ERRORS.has(PayoutWalletErrorCode.WRONG_CODE)).toBe(false);
  });
});
