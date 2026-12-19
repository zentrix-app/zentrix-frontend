import { z } from 'zod';

/** GET /payout-wallets/:tenantId/:tenantUserId item; backend mixes snake_case and legacy keys. */
export const payoutWalletDtoSchema = z.looseObject({
  is_default: z.boolean().optional(),
  wallet_address: z.string().optional(),
  address: z.string().optional(),
  status: z.string().optional(),
  verified: z.boolean().optional()
});

export const payoutWalletListSchema = z.array(payoutWalletDtoSchema);

/** The gateway returns either the bare list or `{ data: [...] }`. */
export const payoutWalletResponseSchema = z.union([
  payoutWalletListSchema,
  z.looseObject({ data: payoutWalletListSchema.nullable() })
]);

export type PayoutWalletDto = z.output<typeof payoutWalletDtoSchema>;
