import { z } from 'zod';
import { AgentStatus, UserStatus, UserTier } from './types';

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
    brokerName: optionalText,
    agentStatus: z.enum(AgentStatus).optional().catch(undefined),
    createdAt: optionalText
  })
});
