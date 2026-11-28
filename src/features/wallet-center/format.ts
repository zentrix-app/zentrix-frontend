import { BLOCKCHAIN_EXPLORERS } from '@/config/constants';
import { formatAmount, formatSigned } from '@/lib/format-number';
import { WITHDRAW_AMOUNT_DECIMALS } from './constants';

const DISPLAY_DECIMALS = 2;
const AMOUNT_SCALE = 10 ** WITHDRAW_AMOUNT_DECIMALS;

// 0x9f2c6e…a41e -> 0x9f2c…a41e
export function truncateHex(value: string, head = 4, tail = 4): string {
  if (value.length <= head + tail + 2) return value;
  return `${value.slice(0, head + 2)}…${value.slice(-tail)}`;
}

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

// Largest amount one request may take: min(available, per-withdrawal limit), floored to 6 dp
export function maxWithdrawable(available: number, maxAmount: number): number {
  const cap = Math.max(0, Math.min(available, maxAmount));
  return Math.floor(Number((cap * AMOUNT_SCALE).toFixed(2))) / AMOUNT_SCALE;
}

// Percentage of balance, floored to whole cents
export function presetAmount(available: number, percent: number): number {
  return Math.floor((Math.round(available * 100) * percent) / 100) / 100;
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
