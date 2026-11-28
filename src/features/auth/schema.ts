import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const referralCodeSchema = z
  .string()
  .trim()
  .min(3, 'Referral code must be at least 3 characters')
  .max(32, 'Referral code is too long')
  .optional();

export const ssoAuthorizeSchema = z.object({
  tenant_code: z.string().trim().min(1),
  redirect_uri: z.string().trim().min(1),
  referral_code: referralCodeSchema
});

export const ssoCallbackSchema = z.object({
  tenant_code: z.string().trim().min(1),
  code: z.string().trim().min(1),
  state: z.string().trim().min(1),
  login_ticket: z.string().trim().min(1),
  referral_code: referralCodeSchema
});

export type SsoAuthorizePayload = z.infer<typeof ssoAuthorizeSchema>;
export type SsoCallbackPayload = z.infer<typeof ssoCallbackSchema>;
