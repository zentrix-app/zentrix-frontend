'use client';

import { useTranslations } from 'next-intl';
import { useAppUser } from '@/lib/auth';
import { Card, CardContent } from '@/components/ui/card';
import { toTier } from '../tier';
import { Tier } from '../types';
import { useTransactionFeed } from '../use-transaction-feed';
import { TransactionTableHeader } from './transaction-table-header';
import { TransactionEmptyRow, TransactionRow, TransactionSkeletonRows } from './transaction-rows';

interface TransactionTableProps {
  selectedExchangeId: string;
  selectedNodeId?: string;
}

const COLUMN_CLASSES = [
  // Phones show the id and volume under the trader and rebate instead
  { key: 'colTxId', className: 'max-[700px]:hidden py-2.5 px-3.5 w-28 whitespace-nowrap' },
  { key: 'colTrader', className: 'py-2.5 px-3.5 whitespace-nowrap min-[701px]:min-w-[120px]' },
  { key: 'colVolume', className: 'max-[700px]:hidden py-2.5 px-3.5 text-right whitespace-nowrap' },
  { key: 'colRebate', className: 'py-2.5 px-3.5 text-right whitespace-nowrap' },
  { key: 'colTime', className: 'py-2.5 px-3.5 text-center w-24 whitespace-nowrap' }
] as const;

// The amount a trade shows is a different one for each tier
const AMOUNT_LABELS = {
  [Tier.F0]: 'colPaid',
  [Tier.F1]: 'colBranch',
  [Tier.F2]: 'colRebate'
} as const;

export function TransactionTable({ selectedExchangeId, selectedNodeId }: TransactionTableProps) {
  const t = useTranslations('exchange.transactionTable');
  const { user } = useAppUser();
  const amountKey = AMOUNT_LABELS[toTier(user?.tier, Tier.F0)];
  const feed = useTransactionFeed(selectedExchangeId, selectedNodeId);

  return (
    <Card className='bg-card/40 border border-border/50 shadow-xl backdrop-blur-md rounded-2xl relative overflow-hidden w-full h-full flex flex-col animate-in fade-in zoom-in-95 duration-300'>
      <TransactionTableHeader
        period={feed.period}
        searchQuery={feed.searchQuery}
        isSimulating={feed.isSimulating}
        onToggleSimulation={feed.toggleSimulation}
        onPeriodChange={feed.setPeriod}
        onSearchChange={feed.setSearch}
      />

      <CardContent className='p-0 flex-1 min-h-0 overflow-y-auto overflow-x-auto relative'>
        <table className='w-full text-left border-collapse min-[701px]:min-w-[500px]'>
          <thead className='sticky top-0 z-10 bg-card/95 backdrop-blur-md border-b border-border/40 shadow-xs'>
            <tr className='text-[10px] font-black text-muted-foreground uppercase tracking-wider'>
              {COLUMN_CLASSES.map(({ key, className }) => (
                <th key={key} className={className}>
                  {t(key === 'colRebate' ? amountKey : key)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className='divide-y divide-border/20 text-xs font-semibold text-foreground'>
            {feed.isLoading ? (
              <TransactionSkeletonRows />
            ) : feed.isError ? (
              <TransactionEmptyRow title={t('loadError')} description={t('loadErrorDesc')} />
            ) : feed.transactions.length === 0 ? (
              <TransactionEmptyRow
                title={feed.searchQuery ? t('noSearchFound') : t('noTransactionsPeriod')}
                description={
                  feed.searchQuery
                    ? t('noSearchFoundDesc', { query: feed.searchQuery })
                    : t('noTransactionsPeriodDesc')
                }
              />
            ) : (
              feed.transactions.map((tx) => <TransactionRow key={tx.id} tx={tx} />)
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
