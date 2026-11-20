import { z } from 'zod';
import { isBep20Address } from '../utils/format';

export const bep20AddressSchema = z
  .string()
  .trim()
  .min(1, 'required')
  .refine(isBep20Address, 'format');

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'invalidOtp');
