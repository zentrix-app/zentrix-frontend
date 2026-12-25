'use client';

import * as React from 'react';
import { useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ZSegmented, type ZTone } from '@/components/zentrix/primitives';
import { cn } from '@/lib/utils';
import { TRADE_FILTER_ALL } from '../constants';
import {
  TradeMemberTierEnum,
  TradeTypeFilterEnum,
  type TradeMemberOption,
  type TradesLedgerFilters as LedgerFiltersState
} from '../types';

export const TIER_PILL_TONE: ReadonlyMap<TradeMemberTierEnum, ZTone> = new Map([
  [TradeMemberTierEnum.SELF, 'neu'],
  [TradeMemberTierEnum.F1, 'pri'],
  [TradeMemberTierEnum.F2, 'info'],
  [TradeMemberTierEnum.UNLINKED, 'warn']
]);

export const TIER_LABEL_KEY: ReadonlyMap<TradeMemberTierEnum, string> = new Map([
  [TradeMemberTierEnum.SELF, 'tierSelf'],
  [TradeMemberTierEnum.F1, 'tierF1'],
  [TradeMemberTierEnum.F2, 'tierF2'],
  [TradeMemberTierEnum.UNLINKED, 'tierUnlinked']
]);

export interface TradesLedgerFilterControlsProps {
  filters: LedgerFiltersState;
  members: TradeMemberOption[];
  showMembers: boolean;
  onChange: (patch: Partial<LedgerFiltersState>) => void;
  triggerClassName?: string;
}

export function TradesLedgerFilterControls({
  filters,
  members,
  showMembers,
  onChange,
  triggerClassName
}: TradesLedgerFilterControlsProps) {
  const t = useTranslations('trade.list');

  const f1Agents = React.useMemo(
    () => members.filter((m) => m.tier === TradeMemberTierEnum.F1),
    [members]
  );

  const visibleMembers = React.useMemo(() => {
    if (!filters.agentId) return members;
    return members.filter((m) => m.id === filters.agentId || m.parentAgentId === filters.agentId);
  }, [members, filters.agentId]);

  return (
    <>
      {showMembers && f1Agents.length > 0 && (
        <Select
          value={filters.agentId || TRADE_FILTER_ALL}
          onValueChange={(value) =>
            onChange({
              agentId: value === TRADE_FILTER_ALL ? '' : value,
              traderId: ''
            })
          }
        >
          <SelectTrigger
            aria-label={t('filterAgentAria')}
            className={cn('h-10 w-[180px] shrink-0', triggerClassName)}
          >
            <SelectValue placeholder={t('allAgents')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TRADE_FILTER_ALL}>{t('allAgents')}</SelectItem>
            {f1Agents.map((agent) => (
              <SelectItem key={agent.id} value={agent.id}>
                {`${t('tierF1')} · ${agent.name}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      {showMembers && visibleMembers.length > 0 && (
        <Select
          value={filters.traderId || TRADE_FILTER_ALL}
          onValueChange={(value) => onChange({ traderId: value === TRADE_FILTER_ALL ? '' : value })}
        >
          <SelectTrigger
            aria-label={t('filterMemberAria')}
            className={cn('h-10 w-[200px] shrink-0', triggerClassName)}
          >
            <SelectValue placeholder={t('allMembers')} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={TRADE_FILTER_ALL}>{t('allMembers')}</SelectItem>
            {visibleMembers.map((member) => {
              const tierKey = TIER_LABEL_KEY.get(member.tier);
              const prefix = tierKey ? t(tierKey) : member.tier;
              return (
                <SelectItem key={member.id} value={member.id}>
                  {`${prefix} · ${member.name}`}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      )}

      <ZSegmented
        ariaLabel={t('filterTypeAria')}
        value={filters.type}
        onValueChange={(type) => onChange({ type })}
        options={[
          { value: TradeTypeFilterEnum.ALL, label: t('typeAll') },
          { value: TradeTypeFilterEnum.TRADE, label: t('typeTrade') },
          { value: TradeTypeFilterEnum.CLAWBACK, label: t('typeClawback') }
        ]}
      />
    </>
  );
}
