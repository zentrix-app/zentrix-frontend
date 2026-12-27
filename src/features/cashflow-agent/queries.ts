'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { QUERY_KEYS } from '@/lib/query-keys';
import { useAppAuth } from '@/lib/auth';
import { tierOfPersona, type ViewPersona } from '@/lib/view-persona';
import type { CashflowPeriod } from './enums';
import { shouldRetryCashflow } from './errors';
import { cashflowAgentService } from './service';
import type { CashflowChatMessage, CashflowChatRequest } from './types';

export function useCashflowBriefingQuery(
  persona: ViewPersona,
  period: CashflowPeriod,
  locale: string
) {
  const { user } = useAppAuth();
  const tier = tierOfPersona(persona);
  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  return useQuery({
    queryKey: QUERY_KEYS.ai.briefing(tier, period, locale, tenantId, tenantUserId),
    queryFn: ({ signal }) => {
      if (!tenantId || !tenantUserId) {
        throw new Error('Missing authenticated tenant context');
      }
      return cashflowAgentService.getBriefing(
        {
          tenantId,
          tenantUserId,
          tier,
          period,
          locale
        },
        { signal }
      );
    },
    enabled: Boolean(tenantId && tenantUserId),
    retry: shouldRetryCashflow
  });
}

/** Only a trader's page asks for it; null data means the trades could not be read. */
export function useTradeActivityQuery(period: CashflowPeriod, isTrader: boolean) {
  const { user } = useAppAuth();
  const tenantId = user?.tenantId;
  const tenantUserId = user?.tenantUserId;

  return useQuery({
    queryKey: QUERY_KEYS.ai.tradeActivity(period, tenantId, tenantUserId),
    queryFn: ({ signal }) => {
      if (!tenantId || !tenantUserId) {
        throw new Error('Missing authenticated tenant context');
      }
      return cashflowAgentService.getTradeActivity({ tenantId, tenantUserId, period }, { signal });
    },
    enabled: isTrader && Boolean(tenantId && tenantUserId)
  });
}

export function useCashflowChatMutation() {
  const t = useTranslations('cashflowAgent.reply');
  return useMutation<CashflowChatMessage, Error, CashflowChatRequest>({
    mutationFn: (request) => cashflowAgentService.sendChat(request, t)
  });
}
