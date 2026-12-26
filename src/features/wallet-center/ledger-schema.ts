import { z } from 'zod';

const decimal = z
  .union([z.number(), z.string().min(1)])
  .transform(Number)
  .pipe(z.number());

/** GET /wallet/ledger item. */
const ledgerRowWireSchema = z.looseObject({
  id: z.string(),
  type: z.string(),
  available_before: decimal,
  available_after: decimal,
  pending_before: decimal,
  pending_after: decimal,
  held_before: decimal,
  held_after: decimal,
  reference_type: z.string().nullish(),
  ref: z.string().nullish(),
  reason: z.string().nullish(),
  created_at: z.string()
});

export const ledgerWireSchema = z.array(ledgerRowWireSchema);

export type LedgerRowWire = z.infer<typeof ledgerRowWireSchema>;
