import { z } from 'zod';
import { PayoutQueueReason, PayoutStatus } from './types';

const payoutStatusSchema = z.enum(PayoutStatus).catch(PayoutStatus.PENDING);
const looseText = z.string().nullish();
const looseNumber = z.union([z.number(), z.string()]).nullish();

/** GET /payouts/:withdrawal_id — Go payout-svc returns snake_case TrackedPayout (camelCase accepted too). */
export const payoutDetailWireSchema = z.looseObject({
  withdrawal_id: looseText,
  withdrawalId: looseText,
  tenant_id: looseText,
  tenantId: looseText,
  tenant_user_id: looseText,
  tenantUserId: looseText,
  to_address: looseText,
  toAddress: looseText,
  receive_amount: looseNumber,
  receiveAmount: looseNumber,
  currency: looseText,
  tx_hash: looseText,
  txHash: looseText,
  status: payoutStatusSchema,
  broadcast_at: looseText,
  broadcastAt: looseText,
  confirmed_at: looseText,
  confirmedAt: looseText,
  confirmed_block: looseNumber,
  confirmedBlock: looseNumber,
  failure_reason: looseText,
  errorReason: looseText,
  queue_reason: z.enum(PayoutQueueReason).nullish().catch(undefined),
  next_attempt_at: looseText,
  updated_at: looseText,
  updatedAt: looseText
});

/** GET /payouts/hot-wallet/balance — Go payout-svc HotWalletBalanceResponse. */
export const hotWalletBalanceDtoSchema = z.looseObject({
  network: looseText,
  native_gas_bnb: looseNumber,
  token_usdt: looseNumber,
  tracked_count: looseNumber,
  address: z.unknown().optional(),
  balance: z.unknown().optional(),
  currency: looseText,
  updated_at: looseText
});
