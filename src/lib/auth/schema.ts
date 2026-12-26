import { z } from 'zod';
import { ReferralStatus, UserStatus, UserTier } from './types';

const optionalText = z.string().optional().catch(undefined);

/** `data` of the BFF's /api/auth/me. */
export const sessionResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.string(),
    name: z.string(),
    tier: z.enum(UserTier),
    status: z.enum(UserStatus),
    tenantId: optionalText,
    tenantUserId: optionalText,
    referralCode: optionalText,
    referralStatus: z.enum(ReferralStatus).optional().catch(undefined),
    createdAt: optionalText
  })
});
