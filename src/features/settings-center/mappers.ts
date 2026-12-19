import { ViewPersona } from '@/lib/view-persona';
import { ACTIVE_WALLET_STATUS, PENDING_WALLET_STATUSES } from './constants';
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

const preferDefault = (wallets: PayoutWalletDto[]) =>
  wallets.find((wallet) => wallet.is_default) ?? wallets[0];

const addressOf = (wallet: PayoutWalletDto) => wallet.wallet_address || wallet.address || '';

/** ACTIVE wallet (default first) is verified; a pending one is shown unverified so it can be re-verified. */
export function toPayoutWallet(wallets: PayoutWalletDto[]): PayoutWallet | null {
  const active = wallets.filter((wallet) => wallet.status === ACTIVE_WALLET_STATUS);
  if (active.length > 0) return { address: addressOf(preferDefault(active)), verified: true };
  const pending = wallets.filter((wallet) => PENDING_WALLET_STATUSES.has(wallet.status ?? ''));
  return pending.length > 0
    ? { address: addressOf(preferDefault(pending)), verified: false }
    : null;
}
