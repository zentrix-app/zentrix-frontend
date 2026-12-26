import { useTranslations } from 'next-intl';
import type { CsvColumn } from '@/lib/csv';
import { EXPORT_PAGE_SIZE, fetchAllPages } from '@/lib/services/fetch-all-pages';
import { matchesLedgerFilter } from './ledger-mappers';
import { ledgerService } from './ledger-service';
import {
  LedgerEntryType,
  type IncomeKind,
  type LedgerEntry,
  type LedgerFilter
} from './ledger-types';

/** Whole ledger as CSV, keeping only the rows of the chosen filter. */
export function useLedgerExport(incomeKind: IncomeKind, filter: LedgerFilter) {
  const t = useTranslations('settingsCenter.ledger');
  const tReason = useTranslations('trade.reasons');

  const columns: ReadonlyArray<CsvColumn<LedgerEntry>> = [
    { header: t('columns.time'), value: (row) => row.at },
    {
      header: t('columns.type'),
      value: ({ type }) =>
        type === LedgerEntryType.INCOME ? t(`income.${incomeKind}`) : t(`types.${type}`)
    },
    { header: t('csv.reference'), value: (row) => row.reference },
    {
      header: t('csv.reason'),
      value: (row) => (row.clawbackReason ? tReason(row.clawbackReason) : row.note)
    },
    { header: t('csv.heldChange'), value: (row) => row.held.change },
    { header: t('csv.heldAfter'), value: (row) => row.held.after },
    { header: t('csv.availableChange'), value: (row) => row.available.change },
    { header: t('csv.availableAfter'), value: (row) => row.available.after },
    { header: t('csv.processingChange'), value: (row) => row.processing.change },
    { header: t('csv.processingAfter'), value: (row) => row.processing.after }
  ];

  async function loadRows(): Promise<LedgerEntry[]> {
    const rows = await fetchAllPages(
      (page) => ledgerService.getLedger(page, EXPORT_PAGE_SIZE),
      (row) => row.id
    );
    return rows.filter((row) => matchesLedgerFilter(row, filter));
  }

  return { columns, loadRows };
}
