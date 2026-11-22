'use client';

import { useCallback, useState } from 'react';
import { parseAsString, parseAsInteger, useQueryStates } from 'nuqs';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';

export const exchangeSearchParams = {
  exchange: parseAsString.withDefault(''),
  node: parseAsString.withDefault(''),
  period: parseAsString.withDefault('day'),
  page: parseAsInteger.withDefault(1),
  search: parseAsString.withDefault('')
};

export function useExchangeParams() {
  return useQueryStates(exchangeSearchParams, {
    history: 'push',
    shallow: true
  });
}

export function useExchangeManager() {
  const tenant = useCurrentTenant();
  const { user } = useAppUser();
  const [params, setParams] = useExchangeParams();

  const activeExchangeId = tenant.exchange.id;
  const selectedNodeId = params.node || undefined;
  const [selectedNodeLabel, setSelectedNodeLabel] = useState<string | undefined>(undefined);

  const tier = user?.tier || 'F0';
  const tierLabel =
    tier === 'F2' ? 'TRADER (F2)' : tier === 'F1' ? 'SUB-IB (F1)' : 'MASTER IB (F0)';
  const referralCode = user?.referralCode || null;

  const handleSelectNode = useCallback(
    (id: string | undefined, label: string | undefined) => {
      setParams({
        exchange: activeExchangeId,
        node: id || null
      });
      setSelectedNodeLabel(label);
    },
    [activeExchangeId, setParams]
  );

  return {
    tenant,
    tier,
    tierLabel,
    referralCode,
    activeExchangeId,
    selectedNodeId,
    selectedNodeLabel,
    handleSelectNode
  };
}
