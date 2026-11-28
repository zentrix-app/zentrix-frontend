import { z } from 'zod';
import { TOTP_CODE_PATTERN } from '@/lib/auth/constants';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  totpCode: z.string().trim().regex(TOTP_CODE_PATTERN, 'Enter the 6-digit code')
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().min(1, 'Email is required').email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  referralCode: z.string().trim().optional()
});

export type RegisterFormValues = z.infer<typeof registerSchema>;
