const BEP20_ADDRESS = /^0x[0-9a-fA-F]{40}$/;

export function isBep20Address(value: string): boolean {
  return BEP20_ADDRESS.test(value);
}

// minh.nguyen@gmail.com -> m•••n@gmail.com
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at < 1) return email;
  const local = email.slice(0, at);
  return `${local[0]}•••${local.length > 1 ? local[local.length - 1] : ''}${email.slice(at)}`;
}

// Re-exported for change-wallet-otp-step
export { truncateHex } from '@/lib/format-address';

// 900 -> 15:00
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}
