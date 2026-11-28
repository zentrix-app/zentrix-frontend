import { z } from 'zod';
import { PayoutStatus } from './types';

const payoutStatusSchema = z.enum(PayoutStatus);

/** GET /payouts/:withdrawal_id (backend omits tenant/currency fields on some payloads). */
export const payoutDetailDtoSchema = z.looseObject({
  withdrawalId: z.string(),
  tenantId: z.string().optional(),
  tenantUserId: z.string().optional(),
  toAddress: z.string(),
  receiveAmount: z.number(),
  currency: z.string().optional(),
  txHash: z.string().optional(),
  status: payoutStatusSchema,
  broadcastAt: z.string().optional(),
  confirmedAt: z.string().optional(),
  errorReason: z.string().optional(),
  updatedAt: z.string().optional()
});

export const retryPayoutResponseDtoSchema = z.looseObject({
  message: z.string().optional(),
  status: payoutStatusSchema,
  withdrawalId: z.string()
});

/** GET /payouts/hot-wallet/balance, either bare or wrapped in `{ data }`. */
export const hotWalletBalanceDtoSchema = z.looseObject({
  address: z.unknown().optional(),
  balance: z.unknown().optional(),
  token_usdt: z.unknown().optional(),
  currency: z.string().optional(),
  updated_at: z.string().optional()
});
