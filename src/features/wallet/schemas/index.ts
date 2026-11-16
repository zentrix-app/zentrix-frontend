import { z } from 'zod';

export const EVM_ADDRESS_REGEX = /^0x[a-fA-F0-9]{40}$/;
export const MIN_WITHDRAWAL_AMOUNT = 10;

export const WALLET_ERROR_KEYS = {
  ADDRESS_REQUIRED: 'wallet.validation.addressRequired',
  ADDRESS_INVALID: 'wallet.validation.addressInvalid',
  AMOUNT_INVALID: 'wallet.validation.amountInvalid',
  AMOUNT_MIN: 'wallet.validation.amountMin',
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
    .min(MIN_WITHDRAWAL_AMOUNT, WALLET_ERROR_KEYS.AMOUNT_MIN),
  payoutWalletId: z.string().min(1, WALLET_ERROR_KEYS.WALLET_REQUIRED)
});

export type WithdrawalFormValues = z.infer<typeof withdrawalSchema>;
