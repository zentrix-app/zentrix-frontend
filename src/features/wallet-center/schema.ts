import { z } from 'zod';
import {
  ChainType,
  PayoutWalletStatus,
  WalletAccountStatus,
  WithdrawalDtoStatus,
  WithdrawalSource
} from './types';
import { DEFAULT_MIN_WITHDRAW_AMOUNT, WITHDRAW_AMOUNT_DECIMALS } from './constants';

export const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
export const MIN_WITHDRAWAL_AMOUNT = DEFAULT_MIN_WITHDRAW_AMOUNT;
// Digits with an optional fraction, after grouping commas are stripped
const AMOUNT_INPUT_REGEX = /^\d*\.?\d*$/;

export const WALLET_ERROR_KEYS = {
  ADDRESS_REQUIRED: 'wallet.validation.addressRequired',
  ADDRESS_INVALID: 'wallet.validation.addressInvalid',
  AMOUNT_INVALID: 'wallet.validation.amountInvalid',
  AMOUNT_MIN: 'wallet.validation.amountMin',
  AMOUNT_PRECISION: 'wallet.validation.amountPrecision',
  WALLET_REQUIRED: 'wallet.validation.walletRequired'
} as const;

export const payoutWalletSchema = z.object({
  address: z
    .string()
    .trim()
    .min(1, WALLET_ERROR_KEYS.ADDRESS_REQUIRED)
    .regex(EVM_ADDRESS_REGEX, WALLET_ERROR_KEYS.ADDRESS_INVALID),
  isDefault: z.boolean().default(false)
});

export type PayoutWalletFormValues = z.infer<typeof payoutWalletSchema>;

export const withdrawalSchema = z.object({
  amount: z
    .number({ message: WALLET_ERROR_KEYS.AMOUNT_INVALID })
    .min(MIN_WITHDRAWAL_AMOUNT, WALLET_ERROR_KEYS.AMOUNT_MIN)
    .refine((n) => fractionDigits(String(n)) <= WITHDRAW_AMOUNT_DECIMALS, {
      message: WALLET_ERROR_KEYS.AMOUNT_PRECISION
    }),
  payoutWalletId: z.string().min(1, WALLET_ERROR_KEYS.WALLET_REQUIRED)
});

export type WithdrawalFormValues = z.infer<typeof withdrawalSchema>;

// Number of digits after the decimal point in a plain decimal string
export function fractionDigits(value: string): number {
  const dot = value.indexOf('.');
  return dot < 0 ? 0 : value.length - dot - 1;
}

export enum WithdrawAmountErrorEnum {
  EMPTY = 'empty',
  PRECISION = 'precision',
  MIN = 'min',
  LIMIT = 'limit',
  AVAILABLE = 'available'
}

export interface WithdrawAmountLimits {
  min: number;
  max?: number;
  available: number;
}

// Raw amount input ("1,000.5") -> number; issue messages are WithdrawAmountErrorEnum values
export function withdrawAmountInputSchema({ min, max, available }: WithdrawAmountLimits) {
  const hasCap = max !== undefined;
  const upperBound = hasCap ? Math.min(max, available) : available;
  // The tighter upper bound is reported first
  const upperError =
    hasCap && max <= available ? WithdrawAmountErrorEnum.LIMIT : WithdrawAmountErrorEnum.AVAILABLE;
  return z
    .string()
    .transform((raw) => raw.replace(/,/g, '').trim())
    .refine((v) => AMOUNT_INPUT_REGEX.test(v) && Number(v) > 0, {
      message: WithdrawAmountErrorEnum.EMPTY,
      abort: true
    })
    .refine((v) => fractionDigits(v) <= WITHDRAW_AMOUNT_DECIMALS, {
      message: WithdrawAmountErrorEnum.PRECISION,
      abort: true
    })
    .transform(Number)
    .refine((n) => n >= min, { message: WithdrawAmountErrorEnum.MIN, abort: true })
    .refine((n) => n <= upperBound, { message: upperError });
}

export function withdrawAmountError(
  raw: string,
  limits: WithdrawAmountLimits
): WithdrawAmountErrorEnum | null {
  const res = withdrawAmountInputSchema(limits).safeParse(raw);
  return res.success ? null : (res.error.issues[0]?.message as WithdrawAmountErrorEnum);
}

// ---------------------------------------------------------------------------
// Wire DTOs: the backend mixes snake_case and camelCase, so every field is loose.
// ---------------------------------------------------------------------------

const looseText = z.string().nullish();
const looseNumber = z.union([z.number(), z.string()]).nullish();
const looseFlag = z.unknown().optional();
const looseStatus = z.enum(WithdrawalDtoStatus).nullish().catch(undefined);
const chainTypeOrEvm = z.enum(ChainType).catch(ChainType.EVM);

export const balanceWireSchema = z.looseObject({
  tenant_id: looseText,
  tenantId: looseText,
  tenant_user_id: looseText,
  userId: looseText,
  currency: looseText,
  available_balance: looseNumber,
  availableBalance: looseNumber,
  pending_balance: looseNumber,
  pendingBalance: looseNumber,
  held_balance: looseNumber,
  total_withdrawn: looseNumber,
  totalWithdrawn: looseNumber,
  status: z.enum(WalletAccountStatus).nullish().catch(undefined),
  updated_at: looseText,
  updatedAt: looseText
});

export const payoutWalletWireSchema = z.looseObject({
  id: looseText,
  tenant_user_id: looseText,
  userId: looseText,
  wallet_address: looseText,
  address: looseText,
  chainType: chainTypeOrEvm.optional(),
  is_default: looseFlag,
  isDefault: looseFlag,
  usable_at: looseText,
  status: z.enum(PayoutWalletStatus).nullish().catch(undefined),
  created_at: looseText,
  createdAt: looseText,
  updated_at: looseText,
  updatedAt: looseText
});

// Register / verify answer either the wallet or `{ wallet, otp_code }` (dev-only code is ignored)
export const payoutWalletEnvelopeWireSchema = z.union([
  z.looseObject({ wallet: payoutWalletWireSchema }),
  payoutWalletWireSchema
]);

export const payoutWalletListWireSchema = z.array(payoutWalletWireSchema);

export const withdrawalWireSchema = z.looseObject({
  id: looseText,
  tenant_id: looseText,
  tenantId: looseText,
  tenant_user_id: looseText,
  userId: looseText,
  user_wallet_id: looseText,
  payoutWalletId: looseText,
  wallet_address: looseText,
  payoutAddress: looseText,
  amount: looseNumber,
  fee: looseNumber,
  receive_amount: looseNumber,
  netAmount: looseNumber,
  currency: looseText,
  status: looseStatus,
  tx_hash: looseText,
  txHash: looseText,
  confirmed_block: looseNumber,
  confirmedBlock: looseNumber,
  failure_reason: looseText,
  failureReason: looseText,
  source: z.enum(WithdrawalSource).nullish().catch(undefined),
  approved_at: looseText,
  broadcast_at: looseText,
  completed_at: looseText,
  requested_at: looseText,
  created_at: looseText,
  createdAt: looseText,
  updated_at: looseText,
  updatedAt: looseText
});

export const withdrawalListWireSchema = z.array(withdrawalWireSchema);

export const createWithdrawalWireSchema = z.looseObject({
  id: z.string(),
  status: looseStatus,
  amount: looseNumber,
  fee: looseNumber,
  receive_amount: looseNumber,
  netAmount: looseNumber,
  user_wallet_id: looseText,
  requested_at: looseText,
  created_at: looseText
});

// Every limit is required: a partial answer must not loosen the form
const requiredAmount = z
  .union([z.number(), z.string().min(1)])
  .transform(Number)
  .pipe(z.number().nonnegative());

export const withdrawalLimitsWireSchema = z.object({
  min_amount: requiredAmount,
  max_amount: requiredAmount,
  approval_threshold: requiredAmount,
  // Null when approval is off, missing on older backends
  auto_approve_remaining: requiredAmount.nullish(),
  fee: requiredAmount
});

export const autoWithdrawWireSchema = z.looseObject({
  enabled: z.boolean().nullish(),
  is_enabled: z.boolean().nullish(),
  threshold: looseNumber,
  min_threshold: looseNumber,
  minThreshold: looseNumber,
  user_wallet_id: looseText,
  payoutWalletId: looseText,
  updated_at: looseText,
  updatedAt: looseText,
  available: z.boolean().nullish(),
  last_error: looseText
});

export type BalanceWire = z.infer<typeof balanceWireSchema>;
export type PayoutWalletWire = z.infer<typeof payoutWalletWireSchema>;
export type WithdrawalWire = z.infer<typeof withdrawalWireSchema>;
export type CreateWithdrawalWire = z.infer<typeof createWithdrawalWireSchema>;
export type WithdrawalLimitsWire = z.infer<typeof withdrawalLimitsWireSchema>;
export type AutoWithdrawWire = z.infer<typeof autoWithdrawWireSchema>;
