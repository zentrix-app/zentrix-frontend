import { tradeDetailHref } from '@/config/routes';
import { formatTradeDateTime } from '@/features/trades/format';
import { clawbackReasonSchema } from '@/features/trades/schema';
import { formatWithdrawalCode } from '@/features/wallet-center/format';
import { ViewPersona } from '@/lib/view-persona';
import type { LedgerRowWire } from './schema';
import {
  IncomeKind,
  LedgerEntryType,
  LedgerFilter,
  type LedgerBalanceMove,
  type LedgerEntry
} from './types';

const TRADER_PERSONAS: ReadonlySet<ViewPersona> = new Set([
  ViewPersona.F2,
  ViewPersona.F2_UNLINKED
]);

// Mirrors wallet-svc entity.LedgerType*
const ENTRY_TYPE: ReadonlyMap<string, LedgerEntryType> = new Map([
  ['COMMISSION', LedgerEntryType.INCOME],
  ['COMMISSION_RELEASE', LedgerEntryType.RELEASE],
  ['CLAWBACK', LedgerEntryType.CLAWBACK],
  ['WITHDRAW_HOLD', LedgerEntryType.WITHDRAW_HOLD],
  ['WITHDRAW_SUCCESS', LedgerEntryType.WITHDRAW_SUCCESS],
  ['WITHDRAW_REFUND', LedgerEntryType.WITHDRAW_REFUND],
  ['ADJUSTMENT', LedgerEntryType.ADJUSTMENT]
]);

const ENTRY_FILTER: Record<LedgerEntryType, LedgerFilter> = {
  [LedgerEntryType.INCOME]: LedgerFilter.INCOME,
  [LedgerEntryType.RELEASE]: LedgerFilter.INCOME,
  [LedgerEntryType.CLAWBACK]: LedgerFilter.CORRECTION,
  [LedgerEntryType.ADJUSTMENT]: LedgerFilter.CORRECTION,
  [LedgerEntryType.WITHDRAW_HOLD]: LedgerFilter.PAYOUT,
  [LedgerEntryType.WITHDRAW_SUCCESS]: LedgerFilter.PAYOUT,
  [LedgerEntryType.WITHDRAW_REFUND]: LedgerFilter.PAYOUT
};

const TRADE_REFERENCE = 'COMMISSION_TRANSACTION';
const WITHDRAWAL_REFERENCE = 'WITHDRAWAL';
// Ledger precision; hides binary rounding such as 0.1 + 0.2
const LEDGER_DECIMALS = 6;

export function incomeKindOfPersona(persona: ViewPersona): IncomeKind {
  return TRADER_PERSONAS.has(persona) ? IncomeKind.REBATE : IncomeKind.COMMISSION;
}

export function matchesLedgerFilter(entry: LedgerEntry, filter: LedgerFilter): boolean {
  return filter === LedgerFilter.ALL || ENTRY_FILTER[entry.type] === filter;
}

const toMove = (before: number, after: number): LedgerBalanceMove => ({
  change: Number((after - before).toFixed(LEDGER_DECIMALS)),
  after
});

function referenceOf({ reference_type: type, ref }: LedgerRowWire) {
  if (!ref) return { reference: '' };
  if (type === TRADE_REFERENCE) return { reference: `#${ref}`, href: tradeDetailHref(ref) };
  return { reference: type === WITHDRAWAL_REFERENCE ? formatWithdrawalCode(ref) : ref };
}

export function toLedgerEntry(row: LedgerRowWire): LedgerEntry {
  // A type this version does not know is a change made by the platform
  const type = ENTRY_TYPE.get(row.type) ?? LedgerEntryType.ADJUSTMENT;
  const isClawback = type === LedgerEntryType.CLAWBACK;
  return {
    id: row.id,
    at: formatTradeDateTime(row.created_at),
    type,
    ...referenceOf(row),
    clawbackReason: isClawback ? (clawbackReasonSchema.parse(row.reason) ?? null) : null,
    note: isClawback ? '' : (row.reason ?? ''),
    held: toMove(row.held_before, row.held_after),
    available: toMove(row.available_before, row.available_after),
    processing: toMove(row.pending_before, row.pending_after)
  };
}
