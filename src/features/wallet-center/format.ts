import { BLOCKCHAIN_EXPLORERS } from '@/config/constants';
import { formatAmount, formatSigned } from '@/lib/format-number';

export function bscTxUrl(hash: string): string {
  return BLOCKCHAIN_EXPLORERS.BSC(hash);
}

// Accepts "1,000.00" style input; NaN when empty or malformed
export function parseAmount(raw: string): number {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!cleaned || !/^\d*\.?\d*$/.test(cleaned) || cleaned === '.') return Number.NaN;
  return Math.round(Number(cleaned) * 100) / 100;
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
