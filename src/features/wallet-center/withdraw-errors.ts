import { ApiError } from '@/lib/services/base.service';
import { WITHDRAW_AMOUNT_DECIMALS } from './constants';
import { WithdrawalRefundReasonEnum, type WithdrawalRefundReason } from './types';

export enum WithdrawRequestErrorEnum {
  LIMIT = 'limit',
  PRECISION = 'precision'
}

// i18n key (walletCenter.form) and values for a known backend rejection
export interface WithdrawRequestErrorMessage {
  code: WithdrawRequestErrorEnum;
  key: 'errorLimit' | 'errorPrecision';
  values: Record<string, string | number>;
}

// wallet-svc RequestWithdrawal error messages (ErrWithdrawalAboveMax, ErrWithdrawalPrecision)
const LIMIT_PATTERN = /exceeds the per-withdrawal limit of ([\d.]+) USDT/i;
const PRECISION_PATTERN = /must have at most \d+ decimal places/i;

// payout-svc refund reasons -> display reason
const REFUND_REASON_PATTERNS: ReadonlyArray<[RegExp, WithdrawalRefundReason]> = [
  [/daily payout limit reached/i, WithdrawalRefundReasonEnum.DAILY_LIMIT]
];

function errorTexts(error: unknown): string[] {
  if (error instanceof ApiError) return [error.message, error.error ?? ''];
  return [error instanceof Error ? error.message : ''];
}

export function mapWithdrawRequestError(error: unknown): WithdrawRequestErrorMessage | null {
  for (const text of errorTexts(error)) {
    const limit = LIMIT_PATTERN.exec(text);
    if (limit) {
      return { code: WithdrawRequestErrorEnum.LIMIT, key: 'errorLimit', values: { max: limit[1] } };
    }
    if (PRECISION_PATTERN.test(text)) {
      return {
        code: WithdrawRequestErrorEnum.PRECISION,
        key: 'errorPrecision',
        values: { decimals: WITHDRAW_AMOUNT_DECIMALS }
      };
    }
  }
  return null;
}

export function mapRefundReason(reason: string | null | undefined): WithdrawalRefundReason | null {
  if (!reason) return null;
  const match = REFUND_REASON_PATTERNS.find(([pattern]) => pattern.test(reason));
  return match ? match[1] : null;
}
