import { z } from 'zod';

/** Backend sends numeric fields as either numbers or decimal strings. */
const numericLike = z.union([z.string(), z.number()]);
// Newer fields: an older or odd payload leaves them out instead of failing the page
const newNumber = numericLike.nullish().catch(undefined);

/** Amounts of one set of trades, net of clawbacks, all time. */
export const FlowDtoSchema = z
  .looseObject({
    trades: newNumber,
    lots: newNumber,
    total: newNumber,
    branch: newNumber,
    agent: newNumber,
    trader: newNumber,
    mine: newNumber
  })
  .nullish()
  .catch(undefined);

export const TreeNodeDtoSchema = z.looseObject({
  id: z.string(),
  role: z.string().nullish(),
  parent_tenant_user_id: z.string().nullish(),
  user_id: numericLike.nullish(),
  user_name: z.string().nullish(),
  user_email: z.string().nullish(),
  account_number: z.string().nullish(),
  signed_in: z.boolean().nullish().catch(undefined),
  linked_at: z.string().nullish(),
  created_at: z.string().nullish(),
  total_lots: numericLike.nullish(),
  total_commission: numericLike.nullish(),
  // Sent to an F0 viewer only
  branch_rebate: numericLike.nullish(),
  viewer_commission: numericLike.nullish(),
  flow: FlowDtoSchema
});

export const TreeViewerDtoSchema = z.looseObject({
  user_name: z.string().nullish(),
  created_at: z.string().nullish(),
  total_lots: numericLike.nullish(),
  total_commission: numericLike.nullish()
});

export const DownlineTreeDtoSchema = z.looseObject({
  viewer: TreeViewerDtoSchema.nullish(),
  downlines: z.array(TreeNodeDtoSchema).nullish(),
  unlinked: z.array(TreeNodeDtoSchema).nullish()
});

export const AgreementDtoSchema = z.looseObject({
  rate: numericLike.nullish(),
  effective_from: z.string().nullish()
});

export const AgreementHistoryItemDtoSchema = z.looseObject({
  child_tenant_user_id: z.string().nullish(),
  rate: numericLike.nullish(),
  effective_from: z.string().nullish(),
  effective_to: z.string().nullish(),
  created_at: z.string().nullish()
});

export const AgreementHistoryDtoSchema = z.array(AgreementHistoryItemDtoSchema);

// Null is "no deal yet"; a payload without the field fails instead of passing for one
const myRateSchema = z.looseObject({}).nullable();

export const MyRatesDtoSchema = z.looseObject({
  role: z.string(),
  received: myRateSchema,
  given: myRateSchema,
  earns: z.boolean()
});

export type MyRatesDto = z.output<typeof MyRatesDtoSchema>;
export type FlowDto = z.output<typeof FlowDtoSchema>;
export type TreeNodeDto = z.output<typeof TreeNodeDtoSchema>;
export type DownlineTreeDto = z.output<typeof DownlineTreeDtoSchema>;
export type AgreementDto = z.output<typeof AgreementDtoSchema>;
export type AgreementHistoryItemDto = z.output<typeof AgreementHistoryItemDtoSchema>;
