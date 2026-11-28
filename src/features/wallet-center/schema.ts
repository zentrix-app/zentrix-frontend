import { z } from 'zod';
import {
  DEFAULT_MIN_WITHDRAW_AMOUNT,
  MAX_WITHDRAW_AMOUNT,
  WITHDRAW_AMOUNT_DECIMALS
} from './constants';

export const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
export const MIN_WITHDRAWAL_AMOUNT = DEFAULT_MIN_WITHDRAW_AMOUNT;
// Digits with an optional fraction, after grouping commas are stripped
const AMOUNT_INPUT_REGEX = /^\d*\.?\d*$/;

export const WALLET_ERROR_KEYS = {
  ADDRESS_REQUIRED: 'wallet.validation.addressRequired',
  ADDRESS_INVALID: 'wallet.validation.addressInvalid',
  AMOUNT_INVALID: 'wallet.validation.amountInvalid',
  AMOUNT_MIN: 'wallet.validation.amountMin',
  AMOUNT_MAX: 'wallet.validation.amountMax',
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
    .max(MAX_WITHDRAW_AMOUNT, WALLET_ERROR_KEYS.AMOUNT_MAX)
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
  max: number;
  available: number;
}

// Raw amount input ("1,000.5") -> number; issue messages are WithdrawAmountErrorEnum values
export function withdrawAmountInputSchema({ min, max, available }: WithdrawAmountLimits) {
  // The tighter upper bound is reported first
  const upperError =
    available < max ? WithdrawAmountErrorEnum.AVAILABLE : WithdrawAmountErrorEnum.LIMIT;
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
    .refine((n) => n <= Math.min(max, available), { message: upperError });
}

export function withdrawAmountError(
  raw: string,
  limits: WithdrawAmountLimits
): WithdrawAmountErrorEnum | null {
  const res = withdrawAmountInputSchema(limits).safeParse(raw);
  return res.success ? null : (res.error.issues[0]?.message as WithdrawAmountErrorEnum);
}
