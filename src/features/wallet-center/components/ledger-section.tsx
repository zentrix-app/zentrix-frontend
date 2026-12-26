'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';

import { ExportButton } from '@/components/zentrix/export-button';
import { ZCard, ZCardBody, ZCardHeader } from '@/components/zentrix/primitives';
import { Skeleton } from '@/components/ui/skeleton';
import { LEDGER_ID } from '../constants';
import { WalletLoadError } from './wallet-load-error';
import { useMemberLedger } from '../ledger-queries';
import { LedgerFilter, type IncomeKind } from '../ledger-types';
import { useLedgerExport } from '../use-ledger-export';
import { BalanceLedger } from './balance-ledger';

const SKELETON_ROWS = [0, 1, 2, 3];

/** The signed-in member's own ledger: paging, filter and CSV export. */
export function LedgerSection({ incomeKind }: { incomeKind: IncomeKind }) {
  const t = useTranslations('settingsCenter.ledger');
  const [page, setPage] = React.useState(1);
  const [filter, setFilter] = React.useState<LedgerFilter>(LedgerFilter.ALL);
  const { data, isError, refetch } = useMemberLedger(page);
  const ledgerExport = useLedgerExport(incomeKind, filter);

  if (data) {
    return (
      <BalanceLedger
        entries={data.data}
        incomeKind={incomeKind}
        filter={filter}
        onFilterChange={setFilter}
        pagination={data.pagination}
        onPageChange={setPage}
        exportAction={
          <ExportButton size='sm' label={t('export')} fileName='zentrix-ledger' {...ledgerExport} />
        }
      />
    );
  }
  if (isError) return <WalletLoadError span={12} onRetry={() => void refetch()} />;
  return (
    <ZCard
      id={LEDGER_ID}
      span={12}
      aria-busy='true'
      aria-label={t('title')}
      className='scroll-mt-4 max-[900px]:scroll-mt-20'
    >
      <ZCardHeader title={t('title')} />
      <ZCardBody className='gap-3'>
        {SKELETON_ROWS.map((row) => (
          <Skeleton key={row} className='h-11 w-full rounded-lg' />
        ))}
      </ZCardBody>
    </ZCard>
  );
}
