import { z } from 'zod';
import { KycStatus } from './types';

export const kycStateWireSchema = z.looseObject({
  status: z.enum(KycStatus),
  required: z.boolean(),
  submitted_at: z.string().nullish(),
  reject_reason: z.string().nullish()
});
