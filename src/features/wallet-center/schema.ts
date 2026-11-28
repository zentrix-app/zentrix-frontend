import { z } from 'zod';
import { ChainType, WithdrawalDtoStatus } from './types';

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
  total_withdrawn: looseNumber,
  totalWithdrawn: looseNumber,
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
  verified: looseFlag,
  status: looseText,
  created_at: looseText,
  createdAt: looseText
});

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

export const setDefaultWalletWireSchema = z.looseObject({
  success: z.boolean(),
  defaultWalletId: z.string()
});

export type BalanceWire = z.infer<typeof balanceWireSchema>;
export type PayoutWalletWire = z.infer<typeof payoutWalletWireSchema>;
export type WithdrawalWire = z.infer<typeof withdrawalWireSchema>;
export type CreateWithdrawalWire = z.infer<typeof createWithdrawalWireSchema>;
