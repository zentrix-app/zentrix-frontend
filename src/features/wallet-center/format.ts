import { BLOCKCHAIN_EXPLORERS } from '@/config/constants';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { WITHDRAW_AMOUNT_DECIMALS } from './constants';
import type { WithdrawConfig } from './types';

type ApprovalLimits = Pick<WithdrawConfig, 'approvalThreshold' | 'autoApproveRemaining'>;

const DISPLAY_DECIMALS = 2;
const AMOUNT_SCALE = 10 ** WITHDRAW_AMOUNT_DECIMALS;

export function bscTxUrl(hash: string): string {
  return BLOCKCHAIN_EXPLORERS.BSC(hash);
}

// Accepts "1,000.00" style input as typed (no rounding); NaN when empty or malformed
export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned || !/^\d*\.?\d*$/.test(cleaned) || cleaned === '.') return Number.NaN;
  return Number(cleaned);
}

// Grouped input text keeping up to 6 significant decimals (min 2): 1,000.123456
export function formatInputAmount(value: number): string {
  const fraction = value.toFixed(WITHDRAW_AMOUNT_DECIMALS).split('.')[1]?.replace(/0+$/, '') ?? '';
  return formatAmount(value, Math.max(DISPLAY_DECIMALS, fraction.length));
}

// Largest amount one request may take: min(available, optional cap), floored to 6 dp
export function maxWithdrawable(available: number, maxAmount?: number): number {
  const cap =
    maxAmount === undefined ? Math.max(0, available) : Math.max(0, Math.min(available, maxAmount));
  return Math.floor(Number((cap * AMOUNT_SCALE).toFixed(2))) / AMOUNT_SCALE;
}

// Percentage of withdrawable balance, floored to whole cents
export function presetAmount(maxAmount: number, percent: number): number {
  return Math.floor((Math.round(Math.max(0, maxAmount) * 100) * percent) / 100) / 100;
}

// Limits print without decimals unless they have some: 1,000 / 1,234.56
export function formatLimit(value: number): string {
  return Number.isInteger(value) ? formatAmount(value, 0) : formatInputAmount(value);
}

// Same rule as wallet-svc: strictly above what is left of the 24-hour total
export function needsApproval(
  amount: number,
  { autoApproveRemaining, approvalThreshold }: ApprovalLimits
): boolean {
  const limit = autoApproveRemaining ?? approvalThreshold;
  return limit !== undefined && amount > limit;
}

export function formatBalance(value: number): string {
  return value < 0 ? formatSigned(value) : formatAmount(value);
}

/**
 * Format withdrawal code with unique identification.
 * Handles UUIDs (takes distinguishing suffix) or arbitrary ID strings.
 */
export function formatWithdrawalCode(id: string): string {
  if (!id) return '#WD-00000000';
  const parts = id.split('-');
  if (parts.length > 1) {
    const last = parts[parts.length - 1];
    return `#WD-${last.slice(-8).toUpperCase()}`;
  }
  return `#WD-${id.slice(-8).toUpperCase()}`;
}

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

// 900 -> 15:00
export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}
