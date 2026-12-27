'use client';

import { useCallback, useState } from 'react';
import { parseAsInteger, parseAsString, parseAsStringEnum, useQueryStates } from 'nuqs';
import { useCurrentTenant } from '@/hooks/use-current-tenant';
import { useAppUser } from '@/lib/auth';
import { AgentStatus } from '@/lib/auth/types';
import { DEFAULT_QUERY_PERIOD, TIER_LABELS } from './constants';
import { toTier } from './tier';
import { Period, Tier } from './types';

export const exchangeSearchParams = {
  exchange: parseAsString.withDefault(''),
  node: parseAsString.withDefault(''),
  period: parseAsStringEnum<Period>(Object.values(Period)).withDefault(DEFAULT_QUERY_PERIOD),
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

  const tier = toTier(user?.tier, Tier.F0);
  const tierLabel = TIER_LABELS.get(tier) ?? '';
  const hasNoAgent = user?.agentStatus === AgentStatus.UNLINKED;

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
    hasNoAgent,
    activeExchangeId,
    selectedNodeId,
    selectedNodeLabel,
    handleSelectNode
  };
}
