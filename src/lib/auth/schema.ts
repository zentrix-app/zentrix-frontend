import { z } from 'zod';
import { ReferralStatusEnum, UserStatusEnum, UserTierEnum } from './types';

const optionalText = z.string().optional().catch(undefined);

/** `data` of the BFF's /api/auth/me. */
export const sessionResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    tier: z.enum(UserTierEnum),
    status: z.enum(UserStatusEnum),
    tenantId: optionalText,
    tenantUserId: optionalText,
    referralCode: optionalText,
    referralStatus: z.enum(ReferralStatusEnum).optional().catch(undefined),
    createdAt: optionalText
  })
});
