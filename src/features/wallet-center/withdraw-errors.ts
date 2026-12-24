import { ApiError } from '@/lib/services/base.service';
import { WITHDRAW_AMOUNT_DECIMALS } from './constants';
import { WithdrawalRefundReason } from './types';

export enum WithdrawRequestErrorEnum {
  LIMIT = 'limit',
  PRECISION = 'precision',
  FROZEN = 'frozen',
  DISABLED = 'disabled',
  NEGATIVE = 'negative',
  NO_WALLET = 'noWallet'
}

// i18n key (walletCenter.form) and values for a known backend rejection
export interface WithdrawRequestErrorMessage {
  code: WithdrawRequestErrorEnum;
  key:
    | 'errorLimit'
    | 'errorPrecision'
    | 'errorFrozen'
    | 'errorDisabled'
    | 'errorNegative'
    | 'lock.noWallet';
  values: Record<string, string | number>;
}

// wallet-svc RequestWithdrawal error messages (ErrWithdrawalAboveMax, ErrWithdrawalPrecision)
const LIMIT_PATTERN = /exceeds the per-withdrawal limit of ([\d.]+) USDT/i;
const PRECISION_PATTERN = /must have at most \d+ decimal places/i;

// Rejections without values: ErrWalletFrozen, ErrWithdrawalsDisabled, ErrNegativeBalanceBlock, ErrPayoutWalletNotActive
const PLAIN_REJECTIONS: ReadonlyArray<[RegExp, Omit<WithdrawRequestErrorMessage, 'values'>]> = [
  [/wallet account is frozen/i, { code: WithdrawRequestErrorEnum.FROZEN, key: 'errorFrozen' }],
  [
    /withdrawals are temporarily disabled/i,
    { code: WithdrawRequestErrorEnum.DISABLED, key: 'errorDisabled' }
  ],
  [
    /negative balance blocks withdrawals/i,
    { code: WithdrawRequestErrorEnum.NEGATIVE, key: 'errorNegative' }
  ],
  [/payout wallet not found/i, { code: WithdrawRequestErrorEnum.NO_WALLET, key: 'lock.noWallet' }]
];

// payout-svc refund reasons -> display reason
const REFUND_REASON_PATTERNS: ReadonlyArray<[RegExp, WithdrawalRefundReason]> = [
  [/daily payout limit reached/i, WithdrawalRefundReason.DAILY_LIMIT]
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
    const plain = PLAIN_REJECTIONS.find(([pattern]) => pattern.test(text));
    if (plain) return { ...plain[1], values: {} };
  }
  return null;
}

export function mapRefundReason(reason: string | null | undefined): WithdrawalRefundReason | null {
  if (!reason) return null;
  const match = REFUND_REASON_PATTERNS.find(([pattern]) => pattern.test(reason));
  return match ? match[1] : null;
}
