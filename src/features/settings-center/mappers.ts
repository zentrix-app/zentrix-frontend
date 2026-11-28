import { ViewPersona } from '@/lib/view-persona';
import { ACTIVE_WALLET_STATUS } from './constants';
import type { PayoutWalletDto } from './schema';
import { IncomeKind, LedgerCategory, LedgerEntryType, type PayoutWallet } from './types';

const TRADER_PERSONAS: ReadonlySet<ViewPersona> = new Set([
  ViewPersona.F2,
  ViewPersona.F2_UNLINKED
]);

const ENTRY_CATEGORY = new Map<LedgerEntryType, LedgerCategory>([
  [LedgerEntryType.INCOME, LedgerCategory.INCOME]
]);

export function incomeKindOfPersona(persona: ViewPersona): IncomeKind {
  return TRADER_PERSONAS.has(persona) ? IncomeKind.REBATE : IncomeKind.COMMISSION;
}

export function categoryOfEntryType(type: LedgerEntryType): LedgerCategory {
  return ENTRY_CATEGORY.get(type) ?? LedgerCategory.PAYOUT;
}

/** Picks the default wallet (first as fallback) and normalizes the legacy key variants. */
export function toPayoutWallet(wallets: PayoutWalletDto[]): PayoutWallet | null {
  if (wallets.length === 0) return null;
  const chosen = wallets.find((wallet) => wallet.is_default) ?? wallets[0];
  return {
    address: chosen.wallet_address || chosen.address || '',
    verified: chosen.status === ACTIVE_WALLET_STATUS || chosen.verified === true
  };
}
