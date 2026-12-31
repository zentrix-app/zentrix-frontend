import { ApiError } from '@/lib/services/base.service';
import { WITHDRAW_AMOUNT_DECIMALS } from './constants';
import { WithdrawalRefundReason, type WithdrawalRecord } from './types';

export enum WithdrawRequestErrorEnum {
  LIMIT = 'limit',
  PRECISION = 'precision',
  FROZEN = 'frozen',
  DISABLED = 'disabled',
  NEGATIVE = 'negative',
  NO_WALLET = 'noWallet',
  KYC_REQUIRED = 'kycRequired',
  COOLING_DOWN = 'coolingDown',
  ADDRESS_REFUSED = 'addressRefused',
  SUSPENDED = 'suspended',
  INSUFFICIENT = 'insufficient',
  STATE_CHANGED = 'stateChanged'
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
    | 'errorKyc'
    | 'errorCoolingDown'
    | 'errorAddressRefused'
    | 'errorSuspended'
    | 'errorInsufficient'
    | 'errorStateChanged'
    | 'lock.noWallet';
  values: Record<string, string | number>;
}

// wallet-svc RequestWithdrawal error messages (ErrWithdrawalAboveMax, ErrWithdrawalPrecision)
const LIMIT_PATTERN = /exceeds the per-withdrawal limit of ([\d.]+) USDT/i;
const PRECISION_PATTERN = /must have at most \d+ decimal places/i;

type PlainRejection = Omit<WithdrawRequestErrorMessage, 'values'> & {
  // Code in the answer; the text covers refusals without one and the stored reason of auto-withdraw
  apiCode?: string;
  text: RegExp;
};

const PLAIN_REJECTIONS: readonly PlainRejection[] = [
  {
    apiCode: 'wallet_frozen',
    text: /wallet account is frozen/i,
    code: WithdrawRequestErrorEnum.FROZEN,
    key: 'errorFrozen'
  },
  {
    apiCode: 'withdrawals_disabled',
    text: /withdrawals are temporarily disabled/i,
    code: WithdrawRequestErrorEnum.DISABLED,
    key: 'errorDisabled'
  },
  {
    apiCode: 'negative_balance',
    text: /negative balance blocks withdrawals/i,
    code: WithdrawRequestErrorEnum.NEGATIVE,
    key: 'errorNegative'
  },
  {
    apiCode: 'kyc_required',
    text: /approved identity check is required/i,
    code: WithdrawRequestErrorEnum.KYC_REQUIRED,
    key: 'errorKyc'
  },
  {
    apiCode: 'payout_wallet_cooling_down',
    text: /payout wallet was added recently/i,
    code: WithdrawRequestErrorEnum.COOLING_DOWN,
    key: 'errorCoolingDown'
  },
  {
    apiCode: 'address_sanctioned',
    text: /không được hỗ trợ, vui lòng dùng địa chỉ khác/i,
    code: WithdrawRequestErrorEnum.ADDRESS_REFUSED,
    key: 'errorAddressRefused'
  },
  {
    apiCode: 'member_suspended',
    text: /account is locked/i,
    code: WithdrawRequestErrorEnum.SUSPENDED,
    key: 'errorSuspended'
  },
  {
    apiCode: 'withdrawal_state_changed',
    text: /cannot be settled in its current state|no longer in the expected state/i,
    code: WithdrawRequestErrorEnum.STATE_CHANGED,
    key: 'errorStateChanged'
  },
  {
    text: /insufficient available balance/i,
    code: WithdrawRequestErrorEnum.INSUFFICIENT,
    key: 'errorInsufficient'
  },
  {
    text: /payout wallet not found/i,
    code: WithdrawRequestErrorEnum.NO_WALLET,
    key: 'lock.noWallet'
  }
];

// failure_reason of a withdrawal the member canceled
const CANCELED_BY_MEMBER = 'canceled_by_member';

// Reasons written by payout-svc -> display reason; anything else was typed by an admin
const REFUND_REASON_PATTERNS: ReadonlyArray<[RegExp, WithdrawalRefundReason]> = [
  [/payout stayed queued for 72 hours/i, WithdrawalRefundReason.QUEUE_TIMEOUT],
  [/daily payout limit reached/i, WithdrawalRefundReason.DAILY_LIMIT],
  [/address is on a sanctions list/i, WithdrawalRefundReason.ADDRESS_REFUSED],
  [/exceeds the per-payout limit/i, WithdrawalRefundReason.ABOVE_MAX],
  [
    /not mined before its deadline|transaction failed or reverted/i,
    WithdrawalRefundReason.CHAIN_FAILED
  ],
  [
    /failed to sign payout|more than 6 decimal places|does not match the recorded withdrawal/i,
    WithdrawalRefundReason.SYSTEM
  ]
];

function errorTexts(error: unknown): string[] {
  if (error instanceof ApiError) return [error.message, error.error ?? ''];
  return [error instanceof Error ? error.message : ''];
}

const toMessage = ({ code, key }: PlainRejection): WithdrawRequestErrorMessage => ({
  code,
  key,
  values: {}
});

export function mapWithdrawRequestError(error: unknown): WithdrawRequestErrorMessage | null {
  const apiCode = error instanceof ApiError ? error.code : undefined;
  const byCode = apiCode && PLAIN_REJECTIONS.find((rejection) => rejection.apiCode === apiCode);
  if (byCode) return toMessage(byCode);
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
    const plain = PLAIN_REJECTIONS.find((rejection) => rejection.text.test(text));
    if (plain) return toMessage(plain);
  }
  return null;
}

const HTTP_SERVER_ERROR = 500;

/** No clear refusal: the request may still have created the withdrawal and held the money. */
export const isWithdrawOutcomeUnknown = (error: unknown): boolean =>
  !(error instanceof ApiError) || error.statusCode >= HTTP_SERVER_ERROR;

export const isCanceledByMember = (reason: string | null | undefined): boolean =>
  reason === CANCELED_BY_MEMBER;

/** Why a refunded withdrawal failed: a known system reason, or the text an admin typed. */
export function describeRefund(
  reason: string | null | undefined
): Pick<WithdrawalRecord, 'refundReason' | 'refundNote'> {
  if (!reason || isCanceledByMember(reason)) return {};
  const known = REFUND_REASON_PATTERNS.find(([pattern]) => pattern.test(reason));
  return known ? { refundReason: known[1] } : { refundNote: reason };
}
