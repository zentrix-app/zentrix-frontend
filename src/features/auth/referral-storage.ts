import { SSO_STORAGE_KEYS } from './constants';

export function saveReferralCode(code: string): void {
  if (typeof window === 'undefined') return;
  const cleaned = code.trim().toUpperCase();
  if (cleaned) {
    sessionStorage.setItem(SSO_STORAGE_KEYS.REFERRAL_CODE, cleaned);
  }
}

export function getStoredReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(SSO_STORAGE_KEYS.REFERRAL_CODE) || null;
}

export function clearStoredReferralCode(): void {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SSO_STORAGE_KEYS.REFERRAL_CODE);
}
