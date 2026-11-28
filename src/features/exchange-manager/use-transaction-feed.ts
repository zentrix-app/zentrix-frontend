import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_QUERY_PERIOD,
  TRANSACTION_SIMULATION,
  TRANSACTION_SIMULATOR_ENABLED
} from './constants';
import { useExchangeParams } from './hooks';
import { useBrokerTransactions } from './queries';
import { useExchangeRealtimeStore } from './store';
import { createSimulatedTransaction } from './transaction-simulation';
import { filterBySearch } from './transaction-mappers';
import type { Period } from './types';

/** Historical transactions merged with the realtime buffer, plus period/search URL state. */
export function useTransactionFeed(selectedExchangeId: string, selectedNodeId?: string) {
  const [params, setParams] = useExchangeParams();
  const period = params.period || DEFAULT_QUERY_PERIOD;
  const searchQuery = params.search || '';
  const page = params.page || 1;

  const realtimeTransactions = useExchangeRealtimeStore((state) => state.realtimeTransactions);
  const addTransaction = useExchangeRealtimeStore((state) => state.addTransaction);
  const [isSimulating, setIsSimulating] = useState(false);

  const { data, isLoading, isError } = useBrokerTransactions(
    selectedExchangeId || null,
    selectedNodeId,
    period,
    searchQuery,
    page
  );

  useEffect(() => {
    if (!TRANSACTION_SIMULATOR_ENABLED || !isSimulating) return;
    const interval = setInterval(
      () => addTransaction(createSimulatedTransaction(selectedNodeId)),
      TRANSACTION_SIMULATION.INTERVAL_MS
    );
    return () => clearInterval(interval);
  }, [isSimulating, selectedNodeId, addTransaction]);

  const transactions = useMemo(() => {
    const historical = data?.transactions || [];
    if (!realtimeTransactions.length) return historical;

    const forNode = selectedNodeId
      ? realtimeTransactions.filter((tx) => tx.userId === selectedNodeId)
      : realtimeTransactions;
    return [...filterBySearch(forNode, searchQuery), ...historical];
  }, [data?.transactions, realtimeTransactions, selectedNodeId, searchQuery]);

  return {
    period,
    searchQuery,
    transactions,
    isLoading,
    isError,
    isSimulating,
    toggleSimulation: () => setIsSimulating((prev) => !prev),
    setPeriod: (next: Period) => setParams({ period: next }),
    setSearch: (query: string) => setParams({ search: query || null })
  };
}
