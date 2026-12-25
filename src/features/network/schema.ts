import { z } from 'zod';

/** Backend sends numeric fields as either numbers or decimal strings. */
const numericLike = z.union([z.string(), z.number()]);

export const TreeNodeDtoSchema = z.looseObject({
  id: z.string(),
  role: z.string().nullish(),
  parent_tenant_user_id: z.string().nullish(),
  user_id: numericLike.nullish(),
  user_name: z.string().nullish(),
  user_email: z.string().nullish(),
  account_number: z.string().nullish(),
  referral_code: z.string().nullish(),
  linked_at: z.string().nullish(),
  created_at: z.string().nullish(),
  total_lots: numericLike.nullish(),
  total_commission: numericLike.nullish(),
  // Sent to an F0 viewer only
  branch_rebate: numericLike.nullish(),
  viewer_commission: numericLike.nullish()
});

export const TreeViewerDtoSchema = z.looseObject({
  user_name: z.string().nullish(),
  referral_code: z.string().nullish(),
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

export type TreeNodeDto = z.output<typeof TreeNodeDtoSchema>;
export type DownlineTreeDto = z.output<typeof DownlineTreeDtoSchema>;
export type AgreementDto = z.output<typeof AgreementDtoSchema>;
export type AgreementHistoryItemDto = z.output<typeof AgreementHistoryItemDtoSchema>;
